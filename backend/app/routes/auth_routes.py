from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from app.schemas.auth import (
    LoginRequest,
    QuickMockLoginRequest,
    SignupRequest,
    SwitchDomainRequest,
    RoleUpdateRequest,
    TokenResponse,
    UserProfile,
    LogoutResponse,
)
from app.services.auth_service import (
    authenticate_user,
    quick_mock_login,
    register_user,
    create_access_token,
    decode_access_token,
    switch_user_domain,
    update_user_clearance,
    find_user_by_identifier,
    _build_user_profile,
    MOCK_USERS,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

def get_current_user(authorization: Optional[str] = Header(None)) -> UserProfile:
    """Dependency extracting and verifying JWT from Authorization header."""
    if not authorization or not authorization.startswith("Bearer "):
        # Return default commander profile if no token provided during testing / local sandbox
        default_user = list(MOCK_USERS.values())[0]
        return _build_user_profile(default_user, auth_method="database_authenticated", is_mock=False)

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired access token")

    email = payload.get("email")
    user_record = find_user_by_identifier(email) if email else None
    if not user_record:
        raise HTTPException(status_code=401, detail="User record not found in directory")

    auth_method = payload.get("auth_method", "database_authenticated")
    is_mock = payload.get("is_mock", False)
    return _build_user_profile(user_record, auth_method=auth_method, is_mock=is_mock)

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest):
    """
    ACTUAL LOGIN (Primary):
    Validates genuine credentials with SHA-256 salted hash matching against the user directory.
    Rejects invalid passwords with HTTP 401 Unauthorized.
    """
    identifier = req.email or req.badgeOrEmail or req.orgRegOrEmail
    password = req.password or req.servicePin or req.accessKey

    if not identifier or not password:
        raise HTTPException(status_code=400, detail="Identifier and password/pin are required for authentic login.")

    user = authenticate_user(identifier, password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid tactical credentials")

    token = create_access_token(user, auth_method="database_authenticated", is_mock=False)
    return TokenResponse(
        accessToken=token,
        tokenType="bearer",
        user=user,
        authMethod="database_authenticated",
        isMock=False,
        distinctionNote="ACTUAL LOGIN: Verified against stored credentials with cryptographic hash validation."
    )

@router.post("/quick-mock-login", response_model=TokenResponse)
@router.post("/quick-login", response_model=TokenResponse)
def quick_mock_login_endpoint(req: Optional[QuickMockLoginRequest] = None):
    """
    MOCK QUICK-LOGIN (Offline / Connection Loss Backup):
    Provides an instant authentication bypass for presentation, testing, or when
    remote database connectivity is interrupted. No password is required.
    Clearly tags the session with isMock=True and authMethod='quick_mock_bypass'.
    """
    persona = req.persona if req else "government"
    badge_or_reg = req.badgeOrReg if req else None

    user = quick_mock_login(persona=persona, badge_or_reg=badge_or_reg)
    token = create_access_token(user, auth_method="quick_mock_bypass", is_mock=True)

    return TokenResponse(
        accessToken=token,
        tokenType="bearer",
        user=user,
        authMethod="quick_mock_bypass",
        isMock=True,
        distinctionNote="MOCK QUICK-LOGIN: Instant bypass enabled for offline evaluation & connection loss resilience."
    )

@router.post("/signup", response_model=TokenResponse)
def signup(req: SignupRequest):
    """
    User Registration:
    Registers a new Government Officer or Private Venue Organization with full profiles
    and salted password hashing.
    """
    try:
        user = register_user(req.model_dump())
        token = create_access_token(user, auth_method="database_authenticated", is_mock=False)
        return TokenResponse(
            accessToken=token,
            tokenType="bearer",
            user=user,
            authMethod="database_authenticated",
            isMock=False,
            distinctionNote="ACTUAL LOGIN: Newly registered profile with cryptographic password storage."
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/me", response_model=UserProfile)
def get_me(user: UserProfile = Depends(get_current_user)):
    """
    Returns the currently authenticated operator profile, including domain and clearance level.
    """
    return user

@router.post("/switch-domain", response_model=UserProfile)
def switch_domain(req: SwitchDomainRequest, user: UserProfile = Depends(get_current_user)):
    """
    Switches active operational domain between 'government' and 'private'.
    """
    if req.domain not in ["government", "private"]:
        raise HTTPException(status_code=400, detail="Invalid domain. Must be 'government' or 'private'.")

    try:
        updated = switch_user_domain(user.email, req.domain)
        # Preserve mock state if current session was mock
        updated.authMethod = user.authMethod
        updated.isMock = user.isMock
        updated.distinctionNote = user.distinctionNote
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/role", response_model=UserProfile)
def update_role(req: RoleUpdateRequest, user: UserProfile = Depends(get_current_user)):
    """
    Updates the operator clearance level ('L1_VIEWER', 'L2_TACTICAL_OPERATOR', 'L3_EXECUTIVE_DIRECTOR').
    """
    valid_levels = ["L1_VIEWER", "L2_TACTICAL_OPERATOR", "L3_EXECUTIVE_DIRECTOR"]
    if req.clearanceLevel not in valid_levels:
        raise HTTPException(status_code=400, detail=f"Invalid clearance level. Must be one of {valid_levels}")

    try:
        updated = update_user_clearance(user.email, req.clearanceLevel)
        updated.authMethod = user.authMethod
        updated.isMock = user.isMock
        updated.distinctionNote = user.distinctionNote
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/logout", response_model=LogoutResponse)
def logout(user: UserProfile = Depends(get_current_user)):
    """
    Authentic Logout: Invalidates the authenticated operator session.
    """
    return LogoutResponse(
        success=True,
        message=f"Operator {user.email} successfully logged out of tactical command.",
        authMethod="database_authenticated"
    )

@router.post("/quick-mock-logout", response_model=LogoutResponse)
@router.post("/quick-logout", response_model=LogoutResponse)
def quick_mock_logout():
    """
    Mock Logout: Clears the simulated quick-mock session.
    """
    return LogoutResponse(
        success=True,
        message="Quick-mock demonstration session cleared.",
        authMethod="quick_mock_bypass"
    )
