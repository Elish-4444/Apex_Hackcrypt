import { redirect } from 'next/navigation';

/** Redirect /landing → / so any old links still work. */
export default function LandingRedirect() {
  redirect('/');
}
