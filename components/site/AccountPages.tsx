'use client';

import { AuthExperience } from './AuthExperience';
import { AdminExperience } from './AdminExperience';
import { ApiDirectoryExperience } from './ApiDirectoryExperience';
import { PlansExperience } from './PlansExperience';

export function AccountPage() {
  return <AuthExperience />;
}

export function DirectoryPage() {
  return <ApiDirectoryExperience />;
}

export function PlansPage() {
  return <PlansExperience />;
}

export function AdminPage() {
  return <AdminExperience />;
}
