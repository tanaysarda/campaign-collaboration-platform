import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import { Card, Button, Input, Badge } from '../components';
import { cn } from '../utils/helpers';
import {
  FiUser, FiLock, FiBell, FiShield, FiTrash, FiLogOut,
  FiMail, FiPhone, FiSettings, FiAlertCircle, FiCheck
} from 'react-icons/fi';

const Settings = () => {
  const { user, changePassword, logout, deleteAccount } = useAuth();
  const [activeTab, setActiveTab] = useState('account');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  const tabs = [
    { id: 'account', label: 'Account', icon: FiUser },
    { id: 'security', label: 'Security', icon: FiShield },
    { id: 'notifications', label: 'Notifications', icon: FiBell },
    { id: 'privacy', label: 'Privacy', icon: FiLock },
    { id: 'danger', label: 'Danger Zone', icon: FiAlertCircle },
  ];

  const { values, errors, handleChange, handleBlur, setFieldValue, reset } = useForm({
    initialValues: {
      // Account
      email: user?.email || '',
      username: user?.username || '',
      // Security
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      twoFactorEnabled: false,
      // Notifications
      emailNotifications: true,
      pushNotifications: true,
      marketingEmails: false,
      weeklyDigest: true,
      // Privacy
      profileVisibility: 'public',
      showEmail: false,
      showOnlineStatus: true,
      dataCollection: true,
    },
    validate: (vals) => {
      const errs = {};
      if (vals.newPassword && vals.newPassword.length < 8) {
        errs.newPassword = 'Password must be at least 8 characters';
      }
      if (vals.newPassword !== vals.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match';
      }
      if (vals.newPassword && !vals.currentPassword) {
        errs.currentPassword = 'Current password is required to change password';
      }
      return errs;
    },
    onSubmit: async (vals) => {
      // Handle form submission based on active tab
      console.log('Settings saved:', vals);
    },
  });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await changePassword(values.currentPassword, values.newPassword);
      setFieldValue('currentPassword', '');
      setFieldValue('newPassword', '');
      setFieldValue('confirmPassword', '');
      alert('Password changed successfully');
    } catch (err) {
      console.error('Failed to change password:', err);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    try {
      await deleteAccount(deletePassword);
      logout();
    } catch (err) {
      console.error('Failed to delete account:', err);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Settings tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Account Tab */}
      {activeTab === 'account' && (
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">Account Settings</h2>
          </Card.Header>
          <Card.Body className="space-y-6">
            <div className="flex items-center gap-6">
              <div className="relative">
                <img
                  src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.firstName}+${user?.lastName}&background=6366f1&color=fff`}
                  alt=""
                  className="w-20 h-20 rounded-full object-cover"
                />
                <label className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full hover:bg-primary-dark cursor-pointer">
                  <input type="file" accept="image/*" className="hidden" />
                  <FiCamera className="w-5 h-5" />
                </label>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{user?.firstName} {user?.lastName}</h3>
                <p className="text-gray-500">@{user?.username}</p>
                <p className="text-sm text-gray-400 mt-1">{user?.email}</p>
                {user?.verification?.isVerified && (
                  <Badge variant="success" dot className="mt-2">
                    <FiCheck className="w-3 h-3" /> Verified
                  </Badge>
                )}
              </div>
            </div>

            <hr className="border-gray-200" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="First Name"
                name="firstName"
                value={user?.firstName || ''}
                disabled
              />
              <Input
                label="Last Name"
                name="lastName"
                value={user?.lastName || ''}
                disabled
              />
            </div>

            <Input
              label="Username"
              name="username"
              value={values.username}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.username}
              leftIcon={<FiUser className="w-5 h-5" />}
            />

            <Input
              label="Email"
              type="email"
              name="email"
              value={values.email}
              disabled
              leftIcon={<FiMail className="w-5 h-5" />}
              helperText="Email cannot be changed. Contact support if you need to update it."
            />

            <div className="flex justify-end pt-4">
              <Button variant="secondary">Edit Profile</Button>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">Security</h2>
          </Card.Header>
          <Card.Body className="space-y-6">
            {/* Password */}
            <div>
              <h3 className="font-medium text-gray-900 mb-4">Change Password</h3>
              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                <Input
                  label="Current Password"
                  type="password"
                  name="currentPassword"
                  value={values.currentPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.currentPassword}
                  autoComplete="current-password"
                />
                <Input
                  label="New Password"
                  type="password"
                  name="newPassword"
                  value={values.newPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.newPassword}
                  autoComplete="new-password"
                  helperText="At least 8 characters with uppercase, lowercase, number, and special character"
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  name="confirmPassword"
                  value={values.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                />
                <Button type="submit">Update Password</Button>
              </form>
            </div>

            <hr className="border-gray-200" />

            {/* 2FA */}
            <div>
              <h3 className="font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Authenticator App</p>
                  <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values.twoFactorEnabled}
                    onChange={(e) => setFieldValue('twoFactorEnabled', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
              <p className="text-sm text-gray-500 mt-2">When enabled, you'll need to enter a code from your authenticator app when signing in.</p>
            </div>

            <hr className="border-gray-200" />

            {/* Sessions */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-gray-900">Active Sessions</h3>
                <Button variant="secondary" size="sm">View All</Button>
              </div>
              <div className="space-y-3">
                <div className="p-4 bg-gray-50 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-bg text-primary flex items-center justify-center">
                      <FiMonitor className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Current Session</p>
                      <p className="text-sm text-gray-500">Chrome on Windows • Active now</p>
                    </div>
                  </div>
                  <Badge variant="success" size="xs" dot>Current</Badge>
                </div>
              </div>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">Notification Preferences</h2>
          </Card.Header>
          <Card.Body className="space-y-6">
            {[
              { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive email updates about your account and activity' },
              { key: 'pushNotifications', label: 'Push Notifications', desc: 'Receive push notifications in the app' },
              { key: 'marketingEmails', label: 'Marketing Emails', desc: 'Receive promotional emails about new features and offers' },
              { key: 'weeklyDigest', label: 'Weekly Digest', desc: 'Receive a weekly summary of your campaign activity' },
            ].map(item => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium text-gray-900">{item.label}</p>
                  <p className="text-sm text-gray-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={values[item.key]}
                  onChange={(e) => setFieldValue(item.key, e.target.checked)}
                  className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                />
              </label>
            ))}
          </Card.Body>
        </Card>
      )}

      {/* Privacy Tab */}
      {activeTab === 'privacy' && (
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">Privacy Settings</h2>
          </Card.Header>
          <Card.Body className="space-y-6">
            <div>
              <h3 className="font-medium text-gray-900 mb-4">Profile Visibility</h3>
              <Select
                label="Who can see your profile"
                name="profileVisibility"
                value={values.profileVisibility}
                onChange={handleChange}
                options={[
                  { value: 'public', label: 'Public - Anyone can view your profile' },
                  { value: 'connections', label: 'Connections Only - Only people you\'re connected with' },
                  { value: 'private', label: 'Private - Only you can see your profile' },
                ]}
              />
            </div>

            <hr className="border-gray-200" />

            <div className="space-y-4">
              {[
                { key: 'showEmail', label: 'Show Email', desc: 'Display your email on your public profile' },
                { key: 'showOnlineStatus', label: 'Show Online Status', desc: 'Let others see when you\'re online' },
                { key: 'dataCollection', label: 'Data Collection', desc: 'Allow us to collect usage data to improve the platform' },
              ].map(item => (
                <label key={item.key} className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={values[item.key]}
                    onChange={(e) => setFieldValue(item.key, e.target.checked)}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                </label>
              ))}
            </div>

            <hr className="border-gray-200" />

            <div>
              <h3 className="font-medium text-gray-900 mb-4">Data Management</h3>
              <div className="flex gap-3">
                <Button variant="secondary" leftIcon={<FiDownload size={18} />}>Download My Data</Button>
                <Button variant="secondary" leftIcon={<FiTrash size={18} />}>Request Data Deletion</Button>
              </div>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Danger Zone Tab */}
      {activeTab === 'danger' && (
        <Card className="border-red-200">
          <Card.Header>
            <h2 className="text-lg font-semibold text-red-900 flex items-center gap-2">
              <FiAlertCircle className="w-5 h-5" /> Danger Zone
            </h2>
          </Card.Header>
          <Card.Body className="space-y-6">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="font-medium text-red-900 mb-2">Delete Account</h3>
              <p className="text-red-700 text-sm mb-4">
                Once you delete your account, there is no going back. Please be certain.
                This action will permanently remove your profile, campaigns, messages, and all associated data.
              </p>
              <Button variant="danger" onClick={() => setShowDeleteModal(true)}>
                <FiTrash size={18} /> Delete Account
              </Button>
            </div>

            <hr className="border-gray-200" />

            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Logout Everywhere</h3>
              <p className="text-gray-600 text-sm mb-4">
                Sign out of all devices and sessions. You'll need to log in again on each device.
              </p>
              <Button variant="secondary" onClick={logout}>
                <FiLogOut size={18} /> Logout Everywhere
              </Button>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Delete Account Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setDeletePassword(''); }}
        title="Delete Account"
        description="This action is irreversible. Please confirm by entering your password."
        size="sm"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <Input
            label="Password"
            type="password"
            name="deletePassword"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Enter your password to confirm"
            required
            autoComplete="current-password"
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="secondary" onClick={() => { setShowDeleteModal(false); setDeletePassword(''); }}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              <FiTrash size={18} /> Delete Account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import { FiMonitor, FiCamera } from 'react-icons/fi';

export default Settings;