import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import { Card, Button, Input, Textarea, Select, Badge, Avatar } from '../components';
import { cn, getInitials } from '../utils/helpers';
import {
  FiArrowLeft, FiSave, FiUser, FiBriefcase, FiHeart, FiMail,
  FiMapPin, FiGlobe, FiInstagram, FiYoutube, FiTwitter, FiLinkedin,
  FiTiktok, FiImage, FiCamera, FiX, FiCheck
} from 'react-icons/fi';

const EditProfile = () => {
  const { user, updateProfile, updateSponsorProfile, updateInfluencerProfile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('basic');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: FiUser },
    { id: 'social', label: 'Social Links', icon: FiGlobe },
    { id: 'location', label: 'Location', icon: FiMapPin },
    { id: 'notifications', label: 'Notifications', icon: FiMail },
    { id: 'role', label: user?.role === 'sponsor' ? 'Sponsor Info' : 'Influencer Info', icon: user?.role === 'sponsor' ? FiBriefcase : FiHeart },
  ];

  const { values, errors, handleChange, handleBlur, setFieldValue, reset } = useForm({
    initialValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      username: user?.username || '',
      bio: user?.bio || '',
      website: user?.website || '',
      'location.country': user?.location?.country || '',
      'location.city': user?.location?.city || '',
      'location.timezone': user?.location?.timezone || '',
      'socialLinks.instagram': user?.socialLinks?.instagram || '',
      'socialLinks.twitter': user?.socialLinks?.twitter || '',
      'socialLinks.youtube': user?.socialLinks?.youtube || '',
      'socialLinks.tiktok': user?.socialLinks?.tiktok || '',
      'socialLinks.linkedin': user?.socialLinks?.linkedin || '',
      // Sponsor fields
      companyName: user?.companyName || '',
      companySize: user?.companySize || '',
      industry: user?.industry || '',
      'budgetRange.min': user?.budgetRange?.min || '',
      'budgetRange.max': user?.budgetRange?.max || '',
      // Influencer fields
      niches: user?.niches || [],
      // Preferences
      'preferences.emailNotifications': user?.preferences?.emailNotifications ?? true,
      'preferences.pushNotifications': user?.preferences?.pushNotifications ?? true,
      'preferences.campaignAlerts': user?.preferences?.campaignAlerts ?? true,
      'preferences.matchingAlerts': user?.preferences?.matchingAlerts ?? true,
      'preferences.messageAlerts': user?.preferences?.messageAlerts ?? true,
      'preferences.minimumBudget': user?.preferences?.minimumBudget || '',
      'preferences.autoAcceptMatches': user?.preferences?.autoAcceptMatches ?? false,
    },
    validate: (vals) => {
      const errs = {};
      if (!vals.firstName) errs.firstName = 'First name is required';
      if (!vals.lastName) errs.lastName = 'Last name is required';
      if (vals.username && vals.username.length < 3) errs.username = 'Username must be at least 3 characters';
      if (vals.username && !/^[a-zA-Z0-9_]+$/.test(vals.username)) errs.username = 'Username can only contain letters, numbers, and underscores';
      if (vals.bio && vals.bio.length > 500) errs.bio = 'Bio cannot exceed 500 characters';
      if (vals.website && !/^https?:\/\/.+/.test(vals.website)) errs.website = 'Please enter a valid URL';
      return errs;
    },
    onSubmit: async (vals) => {
      setSaving(true);
      try {
        const basicData = {
          firstName: vals.firstName,
          lastName: vals.lastName,
          username: vals.username,
          bio: vals.bio,
          website: vals.website,
          location: {
            country: vals['location.country'],
            city: vals['location.city'],
            timezone: vals['location.timezone'],
          },
          socialLinks: {
            instagram: vals['socialLinks.instagram'],
            twitter: vals['socialLinks.twitter'],
            youtube: vals['socialLinks.youtube'],
            tiktok: vals['socialLinks.tiktok'],
            linkedin: vals['socialLinks.linkedin'],
          },
          preferences: {
            emailNotifications: vals['preferences.emailNotifications'],
            pushNotifications: vals['preferences.pushNotifications'],
            campaignAlerts: vals['preferences.campaignAlerts'],
            matchingAlerts: vals['preferences.matchingAlerts'],
            messageAlerts: vals['preferences.messageAlerts'],
            minimumBudget: parseFloat(vals['preferences.minimumBudget']) || 0,
            autoAcceptMatches: vals['preferences.autoAcceptMatches'],
          },
        };

        await updateProfile(basicData);

        // Update role-specific profile
        if (user?.role === 'sponsor') {
          await updateSponsorProfile({
            companyName: vals.companyName,
            companySize: vals.companySize,
            industry: vals.industry,
            budgetRange: {
              min: parseFloat(vals['budgetRange.min']) || 0,
              max: parseFloat(vals['budgetRange.max']) || 0,
            },
          });
        } else if (user?.role === 'influencer') {
          await updateInfluencerProfile({
            niches: vals.niches,
          });
        }

        navigate('/profile');
      } catch (err) {
        console.error('Failed to update profile:', err);
      } finally {
        setSaving(false);
      }
    },
  });

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setAvatarPreview(e.target.result);
      reader.readAsDataURL(file);
      // In real app, upload to server
    }
  };

  const handleNicheChange = (niche) => {
    const currentNiches = values.niches || [];
    setFieldValue('niches', currentNiches.includes(niche)
      ? currentNiches.filter(n => n !== niche)
      : [...currentNiches, niche]
    );
  };

  const niches = [
    'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
    'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Lifestyle',
    'Parenting', 'Sports', 'Home & Decor', 'Automotive', 'Other'
  ];

  const socialPlatforms = [
    { key: 'instagram', label: 'Instagram', icon: FiInstagram, placeholder: 'username' },
    { key: 'twitter', label: 'Twitter/X', icon: FiTwitter, placeholder: 'username' },
    { key: 'youtube', label: 'YouTube', icon: FiYoutube, placeholder: 'channel name or URL' },
    { key: 'tiktok', label: 'TikTok', icon: FiTiktok, placeholder: 'username' },
    { key: 'linkedin', label: 'LinkedIn', icon: FiLinkedin, placeholder: 'profile URL' },
  ];

  const companySizes = ['1-10', '11-50', '51-200', '201-500', '500+'];
  const industries = [
    'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
    'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Other'
  ];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
          <FiArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Profile</h1>
          <p className="text-gray-500">Update your profile information</p>
        </div>
        <Button onClick={() => setSaving(false)} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      {/* Avatar */}
      <Card className="mb-6">
        <Card.Body className="text-center py-8">
          <div className="relative inline-block">
            <Avatar
              src={avatarPreview}
              name={`${values.firstName} ${values.lastName}`}
              size="2xl"
              className="bg-gray-100"
            />
            <label className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full hover:bg-primary-dark transition-colors cursor-pointer">
              <FiCamera className="w-5 h-5" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>
          <p className="mt-4 text-sm text-gray-500">Click to upload a new avatar</p>
        </Card.Body>
      </Card>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Profile sections">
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

      {/* Form */}
      <form onSubmit={(e) => { e.preventDefault(); document.getElementById('profile-form')?.dispatchEvent(new Event('submit')); }} id="profile-form" className="space-y-6">
        {/* Basic Info Tab */}
        {activeTab === 'basic' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  name="firstName"
                  value={values.firstName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.firstName}
                  required
                />
                <Input
                  label="Last Name"
                  name="lastName"
                  value={values.lastName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.lastName}
                  required
                />
              </div>
              <Input
                label="Username"
                name="username"
                value={values.username}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.username}
                placeholder="johndoe"
                leftIcon={<FiUser className="w-5 h-5" />}
              />
              <Textarea
                label="Bio"
                name="bio"
                value={values.bio}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.bio}
                placeholder="Tell us about yourself..."
                rows={4}
                maxLength={500}
              />
              <Input
                label="Website"
                name="website"
                value={values.website}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.website}
                placeholder="https://example.com"
                leftIcon={<FiGlobe className="w-5 h-5" />}
              />
            </Card.Body>
          </Card>
        )}

        {/* Social Links Tab */}
        {activeTab === 'social' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Social Media Links</h2>
            </Card.Header>
            <Card.Body className="space-y-4">
              <p className="text-sm text-gray-500">Add your social media profiles. These will be displayed on your public profile.</p>
              {socialPlatforms.map(platform => (
                <Input
                  key={platform.key}
                  label={platform.label}
                  name={`socialLinks.${platform.key}`}
                  value={values[`socialLinks.${platform.key}`] || ''}
                  onChange={handleChange}
                  placeholder={platform.placeholder}
                  leftIcon={<platform.icon className="w-5 h-5" />}
                />
              ))}
            </Card.Body>
          </Card>
        )}

        {/* Location Tab */}
        {activeTab === 'location' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Location</h2>
            </Card.Header>
            <Card.Body className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Country"
                  name="location.country"
                  value={values['location.country']}
                  onChange={handleChange}
                  placeholder="United States"
                />
                <Input
                  label="City"
                  name="location.city"
                  value={values['location.city']}
                  onChange={handleChange}
                  placeholder="New York"
                />
                <Input
                  label="Timezone"
                  name="location.timezone"
                  value={values['location.timezone']}
                  onChange={handleChange}
                  placeholder="America/New_York"
                />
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
            <Card.Body className="space-y-4">
              {[
                { key: 'preferences.emailNotifications', label: 'Email Notifications', desc: 'Receive email updates about your account and campaigns' },
                { key: 'preferences.pushNotifications', label: 'Push Notifications', desc: 'Receive push notifications in the app' },
                { key: 'preferences.campaignAlerts', label: 'Campaign Alerts', desc: 'Get notified about new campaigns matching your profile' },
                { key: 'preferences.matchingAlerts', label: 'Match Notifications', desc: 'Get notified when you\'re matched with a campaign' },
                { key: 'preferences.messageAlerts', label: 'Message Alerts', desc: 'Get notified when you receive new messages' },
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

              <hr className="border-gray-200 my-4" />

              <div>
                <label className="label">Minimum Budget Alert</label>
                <Input
                  type="number"
                  name="preferences.minimumBudget"
                  value={values['preferences.minimumBudget']}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="100"
                  helperText="Only notify about campaigns above this budget"
                />
              </div>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium text-gray-900">Auto-accept Matches</p>
                  <p className="text-sm text-gray-500">Automatically accept campaign matches without review</p>
                </div>
                <input
                  type="checkbox"
                  checked={values['preferences.autoAcceptMatches']}
                  onChange={(e) => setFieldValue('preferences.autoAcceptMatches', e.target.checked)}
                  className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                />
              </label>
            </Card.Body>
          </Card>
        )}

        {/* Role-specific Tab */}
        {activeTab === 'role' && user?.role === 'sponsor' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Sponsor Information</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <Input
                label="Company Name"
                name="companyName"
                value={values.companyName}
                onChange={handleChange}
                placeholder="Acme Inc."
              />
              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Company Size"
                  name="companySize"
                  value={values.companySize}
                  onChange={handleChange}
                  options={[{ value: '', label: 'Select size' }, ...companySizes.map(s => ({ value: s, label: s }))]}
                />
                <Select
                  label="Industry"
                  name="industry"
                  value={values.industry}
                  onChange={handleChange}
                  options={[{ value: '', label: 'Select industry' }, ...industries.map(i => ({ value: i, label: i }))]}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Min Budget"
                  type="number"
                  name="budgetRange.min"
                  value={values['budgetRange.min']}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="100"
                />
                <Input
                  label="Max Budget"
                  type="number"
                  name="budgetRange.max"
                  value={values['budgetRange.max']}
                  onChange={handleChange}
                  placeholder="No limit"
                  min="0"
                  step="100"
                />
              </div>
            </Card.Body>
          </Card>
        )}

        {activeTab === 'role' && user?.role === 'influencer' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Influencer Information</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div>
                <label className="label">Niches</label>
                <div className="flex flex-wrap gap-2">
                  {niches.map(niche => (
                    <label key={niche} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={values.niches?.includes(niche) || false}
                        onChange={() => handleNicheChange(niche)}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-gray-700">{niche}</span>
                    </label>
                  ))}
                </div>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* Submit Actions */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 lg:static lg:border-0 lg:p-0 flex justify-end gap-3">
          <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
            <FiArrowLeft size={18} /> Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditProfile;