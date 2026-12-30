'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { AuthPortalDialog } from '@/features/auth/components/auth-portal-dialog';
import { APP_ROUTES } from '@/lib/constants/routes';

/**
 * Standalone /auth route.
 * Renders the existing Identity & Access Gateway dialog.
 * On success → redirect to /dashboard.
 * On close without auth (user clicked X or backdrop) → back to landing "/".
 */
export default function AuthPage() {
  const router = useRouter();
  const hasNavigatedRef = useRef(false);

  const handleSuccess = () => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    router.replace(APP_ROUTES.dashboard);
  };

  const handleClose = () => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    router.replace(APP_ROUTES.landing);
  };

  return (
    <AuthPortalDialog
      isOpen={true}
      onClose={handleClose}
      onSuccess={handleSuccess}
    />
  );
}
