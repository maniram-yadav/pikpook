'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { useUIStore } from '@/store/uiStore';
import { useToast } from '@/providers/ToastProvider';
import apiClient from '@/lib/apiClient';

export default function SettingsPage() {
  const { data: session } = useSession();
  const { theme, toggleTheme } = useUIStore();
  const { addToast } = useToast();

  const [name, setName] = useState(session?.user?.name || '');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await apiClient.patch('/api/auth/me', { name });
      addToast('Profile updated', 'success');
    } catch {
      addToast('Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 8) {
      addToast('Password must be at least 8 characters', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      await apiClient.post('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });
      addToast('Password changed successfully', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch {
      addToast('Failed to change password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <PageWrapper title="Settings" description="Manage your profile and preferences.">
      <div className="max-w-2xl space-y-6">
        {/* Profile */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Profile</h2>
          <div className="space-y-4">
            <Input
              label="Email"
              value={session?.user?.email || ''}
              disabled
            />
            <Input
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button onClick={handleSaveProfile} loading={saving}>
              Save Changes
            </Button>
          </div>
        </Card>

        {/* Password */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Change Password</h2>
          <div className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
            <Button
              onClick={handleChangePassword}
              loading={changingPassword}
              disabled={!currentPassword || !newPassword}
            >
              Change Password
            </Button>
          </div>
        </Card>

        {/* Preferences */}
        {/* <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Preferences</h2>
          <div className="space-y-4">
            <Select
              label="Theme"
              value={theme}
              onChange={() => toggleTheme()}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
              ]}
            />
          </div>
        </Card> */}
      </div>
    </PageWrapper>
  );
}
