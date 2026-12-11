import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { campaignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import { Card, Button, Input, Textarea, Select, Badge, Loading } from '../components';
import { formatCurrency, cn } from '../utils/helpers';
import {
  FiArrowLeft, FiPlus, FiX, FiImage, FiVideo, FiFile,
  FiCalendar, FiDollarSign, FiTag, FiGrid, FiSave, FiSend
} from 'react-icons/fi';

const CreateCampaign = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [platforms, setPlatforms] = useState([{ platform: '', minFollowers: '', maxFollowers: '', minEngagementRate: '', contentTypes: [] }]);
  const [deliverables, setDeliverables] = useState([{ title: '', description: '', type: 'post', platform: '', dueDate: '' }]);
  const [budgetBreakdown, setBudgetBreakdown] = useState([{ item: '', amount: '', description: '' }]);
  const [assets, setAssets] = useState({ images: [], videos: [], documents: [] });

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: FiFile },
    { id: 'budget', label: 'Budget', icon: FiDollarSign },
    { id: 'requirements', label: 'Requirements', icon: FiTag },
    { id: 'platforms', label: 'Platforms', icon: FiGrid },
    { id: 'deliverables', label: 'Deliverables', icon: FiFile },
    { id: 'assets', label: 'Assets', icon: FiImage },
    { id: 'settings', label: 'Settings', icon: FiGrid },
  ];

  const categories = [
    'Product Launch', 'Brand Awareness', 'App Promotion', 'Event Promotion',
    'Sale/Promotion', 'Content Creation', 'UGC Campaign', 'Affiliate Program',
    'Ambassador Program', 'Giveaway', 'Review', 'Tutorial', 'Other'
  ];

  const niches = [
    'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
    'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Lifestyle',
    'Parenting', 'Sports', 'Home & Decor', 'Automotive', 'Other'
  ];

  const platformOptions = ['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast'];
  const contentTypes = ['post', 'story', 'reel', 'video', 'short', 'blog', 'podcast', 'live'];
  const deliverableTypes = ['post', 'story', 'reel', 'video', 'short', 'blog', 'podcast', 'live', 'other'];

  const { values, errors, handleChange, handleBlur, setFieldValue, reset } = useForm({
    initialValues: {
      title: '',
      description: '',
      shortDescription: '',
      startDate: '',
      endDate: '',
      applicationDeadline: '',
      'budget.total': '',
      'budget.currency': 'USD',
      'budget.paymentTerms': 'completion',
      category: '',
      tags: '',
      'settings.autoMatch': false,
      'settings.requireApproval': true,
      'settings.allowNegotiation': true,
      'settings.visibility': 'public',
    },
    validate: (vals) => {
      const errs = {};
      if (!vals.title || vals.title.length < 5) errs.title = 'Title must be at least 5 characters';
      if (!vals.description || vals.description.length < 50) errs.description = 'Description must be at least 50 characters';
      if (!vals.startDate) errs.startDate = 'Start date is required';
      if (!vals.endDate) errs.endDate = 'End date is required';
      if (vals.startDate && vals.endDate && new Date(vals.startDate) >= new Date(vals.endDate)) {
        errs.endDate = 'End date must be after start date';
      }
      if (!vals['budget.total'] || parseFloat(vals['budget.total']) <= 0) {
        errs['budget.total'] = 'Valid budget is required';
      }
      return errs;
    },
    onSubmit: async (vals) => {
      setSubmitting(true);
      try {
        const campaignData = {
          ...vals,
          budget: {
            total: parseFloat(vals['budget.total']),
            currency: vals['budget.currency'],
            paymentTerms: vals['budget.paymentTerms'],
            breakdown: budgetBreakdown.filter(b => b.item || b.amount).map(b => ({
              item: b.item,
              amount: parseFloat(b.amount) || 0,
              description: b.description,
            })),
          },
          requirements: {
            niches: niches.filter(n => vals[`niche_${n}`]),
            platforms: platforms.filter(p => p.platform).map(p => ({
              platform: p.platform,
              minFollowers: parseInt(p.minFollowers) || undefined,
              maxFollowers: parseInt(p.maxFollowers) || undefined,
              minEngagementRate: parseFloat(p.minEngagementRate) || undefined,
              contentTypes: p.contentTypes,
            })),
            locations: vals.locations?.split(',').map(l => l.trim()).filter(Boolean) || [],
            languages: vals.languages?.split(',').map(l => l.trim()).filter(Boolean) || [],
            ageRange: {
              min: parseInt(vals.ageMin) || 18,
              max: parseInt(vals.ageMax) || 65,
            },
            gender: vals.gender || 'any',
            exclusivity: vals.exclusivity || false,
            usageRights: vals.usageRights || 'campaign_only',
          },
          deliverables: deliverables.filter(d => d.title || d.description).map(d => ({
            title: d.title,
            description: d.description,
            type: d.type,
            platform: d.platform,
            dueDate: d.dueDate,
          })),
          assets: {
            images: assets.images,
            videos: assets.videos,
            documents: assets.documents,
            brandGuidelines: vals.brandGuidelines,
          },
          tags: vals.tags?.split(',').map(t => t.trim()).filter(Boolean) || [],
          settings: {
            autoMatch: vals['settings.autoMatch'],
            requireApproval: vals['settings.requireApproval'],
            allowNegotiation: vals['settings.allowNegotiation'],
            visibility: vals['settings.visibility'],
          },
        };

        const response = await campaignAPI.create(campaignData);
        navigate(`/campaigns/${response.data.campaign._id}`);
      } catch (err) {
        console.error('Failed to create campaign:', err);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handlePlatformChange = (index, field, value) => {
    setPlatforms(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const addPlatform = () => {
    setPlatforms(prev => [...prev, { platform: '', minFollowers: '', maxFollowers: '', minEngagementRate: '', contentTypes: [] }]);
  };

  const removePlatform = (index) => {
    setPlatforms(prev => prev.filter((_, i) => i !== index));
  };

  const handleDeliverableChange = (index, field, value) => {
    setDeliverables(prev => prev.map((d, i) => i === index ? { ...d, [field]: value } : d));
  };

  const addDeliverable = () => {
    setDeliverables(prev => [...prev, { title: '', description: '', type: 'post', platform: '', dueDate: '' }]);
  };

  const removeDeliverable = (index) => {
    setDeliverables(prev => prev.filter((_, i) => i !== index));
  };

  const handleBudgetItemChange = (index, field, value) => {
    setBudgetBreakdown(prev => prev.map((b, i) => i === index ? { ...b, [field]: value } : b));
  };

  const addBudgetItem = () => {
    setBudgetBreakdown(prev => [...prev, { item: '', amount: '', description: '' }]);
  };

  const removeBudgetItem = (index) => {
    setBudgetBreakdown(prev => prev.filter((_, i) => i !== index));
  };

  const handleAssetUpload = (type, files) => {
    // In real app, upload to cloudinary/s3 and get URLs
    const urls = Array.from(files).map(f => URL.createObjectURL(f));
    setAssets(prev => ({ ...prev, [type]: [...prev[type], ...urls] }));
  };

  const removeAsset = (type, index) => {
    setAssets(prev => ({ ...prev, [type]: prev[type].filter((_, i) => i !== index) }));
  };

  if (!user || user.role !== 'sponsor') {
    return (
      <Card className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-500 mb-6">Only sponsors can create campaigns.</p>
        <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
      </Card>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    // Trigger validation and submit
    const form = e.target;
    const submitEvent = new Event('submit', { cancelable: true });
    form.dispatchEvent(submitEvent);
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
          <FiArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Campaign</h1>
          <p className="text-gray-500">Fill in the details to launch your campaign</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setSubmitting(false)}>Save Draft</Button>
          <Button onClick={() => document.getElementById('campaign-form')?.dispatchEvent(new Event('submit'))} disabled={submitting}>
            {submitting ? 'Creating...' : 'Publish Campaign'}
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Campaign creation steps">
          {tabs.map((tab, index) => (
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
      <form id="campaign-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info Tab */}
        {activeTab === 'basic' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <Input
                label="Campaign Title"
                name="title"
                value={values.title}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.title}
                placeholder="e.g., Summer Collection Launch 2024"
                required
                maxLength={100}
              />
              <Textarea
                label="Description"
                name="description"
                value={values.description}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.description}
                placeholder="Describe your campaign goals, target audience, key messages, and any other important details..."
                required
                rows={6}
              />
              <Textarea
                label="Short Description"
                name="shortDescription"
                value={values.shortDescription}
                onChange={handleChange}
                placeholder="Brief summary for campaign cards (max 300 chars)"
                maxLength={300}
                rows={3}
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Start Date"
                  type="date"
                  name="startDate"
                  value={values.startDate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.startDate}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
                <Input
                  label="End Date"
                  type="date"
                  name="endDate"
                  value={values.endDate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.endDate}
                  required
                  min={values.startDate || new Date().toISOString().split('T')[0]}
                />
              </div>
              <Input
                label="Application Deadline"
                type="date"
                name="applicationDeadline"
                value={values.applicationDeadline}
                onChange={handleChange}
                placeholder="Optional: when applications close"
              />
              <Select
                label="Category"
                name="category"
                value={values.category}
                onChange={handleChange}
                options={[{ value: '', label: 'Select category' }, ...categories.map(c => ({ value: c, label: c }))]}
              />
              <Input
                label="Tags"
                name="tags"
                value={values.tags}
                onChange={handleChange}
                placeholder="tag1, tag2, tag3 (comma separated)"
              />
            </Card.Body>
          </Card>
        )}

        {/* Budget Tab */}
        {activeTab === 'budget' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Budget & Payment</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Total Budget"
                  type="number"
                  name="budget.total"
                  value={values['budget.total']}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors['budget.total']}
                  placeholder="0.00"
                  required
                  min="0"
                  step="0.01"
                />
                <Select
                  label="Currency"
                  name="budget.currency"
                  value={values['budget.currency']}
                  onChange={handleChange}
                  options={[
                    { value: 'USD', label: 'USD ($)' },
                    { value: 'EUR', label: 'EUR (€)' },
                    { value: 'GBP', label: 'GBP (£)' },
                    { value: 'INR', label: 'INR (₹)' },
                    { value: 'CAD', label: 'CAD ($)' },
                    { value: 'AUD', label: 'AUD ($)' },
                  ]}
                />
              </div>
              <Select
                label="Payment Terms"
                name="budget.paymentTerms"
                value={values['budget.paymentTerms']}
                onChange={handleChange}
                options={[
                  { value: 'upfront', label: 'Upfront (100% before start)' },
                  { value: 'milestone', label: 'Milestone-based' },
                  { value: 'completion', label: 'On Completion' },
                  { value: 'net15', label: 'Net 15 days' },
                  { value: 'net30', label: 'Net 30 days' },
                  { value: 'net60', label: 'Net 60 days' },
                ]}
              />
              <div>
                <label className="label">Budget Breakdown (Optional)</label>
                {budgetBreakdown.map((item, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      placeholder="Item name"
                      value={item.item}
                      onChange={(e) => handleBudgetItemChange(index, 'item', e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      placeholder="Amount"
                      value={item.amount}
                      onChange={(e) => handleBudgetItemChange(index, 'amount', e.target.value)}
                      className="w-32"
                      step="0.01"
                      min="0"
                    />
                    <Input
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => handleBudgetItemChange(index, 'description', e.target.value)}
                      className="flex-1"
                    />
                    {budgetBreakdown.length > 1 && (
                      <button type="button" onClick={() => removeBudgetItem(index)} className="p-2 text-gray-400 hover:text-red-500">
                        <FiX size={18} />
                      </button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="secondary" size="sm" leftIcon={<FiPlus size={16} />} onClick={addBudgetItem}>
                  Add Budget Item
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* Requirements Tab */}
        {activeTab === 'requirements' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Influencer Requirements</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div>
                <label className="label">Preferred Niches</label>
                <div className="flex flex-wrap gap-2">
                  {niches.map(niche => (
                    <label key={niche} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={values[`niche_${niche}`] || false}
                        onChange={(e) => setFieldValue(`niche_${niche}`, e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-gray-700">{niche}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Target Locations"
                  name="locations"
                  value={values.locations}
                  onChange={handleChange}
                  placeholder="US, UK, CA (comma separated)"
                />
                <Input
                  label="Languages"
                  name="languages"
                  value={values.languages}
                  onChange={handleChange}
                  placeholder="English, Spanish (comma separated)"
                />
              </div>

              <div className="grid grid-cols-4 gap-4">
                <Input
                  label="Min Age"
                  type="number"
                  name="ageMin"
                  value={values.ageMin}
                  onChange={handleChange}
                  min="13"
                  max="100"
                />
                <Input
                  label="Max Age"
                  type="number"
                  name="ageMax"
                  value={values.ageMax}
                  onChange={handleChange}
                  min="13"
                  max="100"
                />
                <Select
                  label="Gender"
                  name="gender"
                  value={values.gender}
                  onChange={handleChange}
                  options={[
                    { value: 'any', label: 'Any' },
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'non-binary', label: 'Non-binary' },
                  ]}
                />
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values.exclusivity || false}
                    onChange={(e) => setFieldValue('exclusivity', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-gray-700">Exclusivity required</span>
                </label>
                <Select
                  label="Usage Rights"
                  name="usageRights"
                  value={values.usageRights}
                  onChange={handleChange}
                  options={[
                    { value: 'campaign_only', label: 'Campaign Only' },
                    { value: 'brand_channels', label: 'Brand Channels' },
                    { value: 'full_rights', label: 'Full Rights' },
                    { value: 'custom', label: 'Custom' },
                  ]}
                  className="w-64"
                />
              </div>
            </Card.Body>
          </Card>
        )}

        {/* Platforms Tab */}
        {activeTab === 'platforms' && (
          <Card>
            <Card.Header>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Required Platforms</h2>
                <Button size="sm" variant="secondary" leftIcon={<FiPlus size={16} />} onClick={addPlatform}>
                  Add Platform
                </Button>
              </div>
            </Card.Header>
            <Card.Body className="space-y-4">
              {platforms.map((platform, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <h4 className="font-medium text-gray-900">Platform #{index + 1}</h4>
                    {platforms.length > 1 && (
                      <button type="button" onClick={() => removePlatform(index)} className="p-2 text-gray-400 hover:text-red-500">
                        <FiX size={18} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Select
                      label="Platform"
                      value={platform.platform}
                      onChange={(e) => handlePlatformChange(index, 'platform', e.target.value)}
                      options={[{ value: '', label: 'Select platform' }, ...platformOptions.map(p => ({ value: p, label: p }))]}
                    />
                    <Input
                      label="Min Followers"
                      type="number"
                      value={platform.minFollowers}
                      onChange={(e) => handlePlatformChange(index, 'minFollowers', e.target.value)}
                      placeholder="0"
                    />
                    <Input
                      label="Max Followers"
                      type="number"
                      value={platform.maxFollowers}
                      onChange={(e) => handlePlatformChange(index, 'maxFollowers', e.target.value)}
                      placeholder="No limit"
                    />
                    <Input
                      label="Min Engagement %"
                      type="number"
                      value={platform.minEngagementRate}
                      onChange={(e) => handlePlatformChange(index, 'minEngagementRate', e.target.value)}
                      placeholder="0"
                      step="0.1"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div>
                    <label className="label">Content Types</label>
                    <div className="flex flex-wrap gap-2">
                      {contentTypes.map(type => (
                        <label key={type} className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={platform.contentTypes?.includes(type) || false}
                            onChange={(e) => {
                              const newTypes = platform.contentTypes?.includes(type)
                                ? platform.contentTypes.filter(t => t !== type)
                                : [...(platform.contentTypes || []), type];
                              handlePlatformChange(index, 'contentTypes', newTypes);
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          <span className="text-sm text-gray-700 capitalize">{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </Card.Body>
          </Card>
        )}

        {/* Deliverables Tab */}
        {activeTab === 'deliverables' && (
          <Card>
            <Card.Header>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Expected Deliverables</h2>
                <Button size="sm" variant="secondary" leftIcon={<FiPlus size={16} />} onClick={addDeliverable}>
                  Add Deliverable
                </Button>
              </div>
            </Card.Header>
            <Card.Body className="space-y-4">
              {deliverables.map((deliverable, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <h4 className="font-medium text-gray-900">Deliverable #{index + 1}</h4>
                    {deliverables.length > 1 && (
                      <button type="button" onClick={() => removeDeliverable(index)} className="p-2 text-gray-400 hover:text-red-500">
                        <FiX size={18} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Input
                      label="Title"
                      value={deliverable.title}
                      onChange={(e) => handleDeliverableChange(index, 'title', e.target.value)}
                      placeholder="e.g., Instagram Reel"
                    />
                    <Select
                      label="Type"
                      value={deliverable.type}
                      onChange={(e) => handleDeliverableChange(index, 'type', e.target.value)}
                      options={deliverableTypes.map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
                    />
                    <Select
                      label="Platform"
                      value={deliverable.platform}
                      onChange={(e) => handleDeliverableChange(index, 'platform', e.target.value)}
                      options={[{ value: '', label: 'Select platform' }, ...platformOptions.map(p => ({ value: p, label: p }))]}
                    />
                    <Input
                      label="Due Date"
                      type="date"
                      value={deliverable.dueDate}
                      onChange={(e) => handleDeliverableChange(index, 'dueDate', e.target.value)}
                    />
                  </div>
                  <Textarea
                    label="Description"
                    value={deliverable.description}
                    onChange={(e) => handleDeliverableChange(index, 'description', e.target.value)}
                    placeholder="Describe what's expected..."
                    rows={3}
                  />
                </div>
              ))}
            </Card.Body>
          </Card>
        )}

        {/* Assets Tab */}
        {activeTab === 'assets' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Campaign Assets</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div>
                <label className="label">Campaign Images</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  {assets.images.map((img, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removeAsset('images', index)} className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full">
                        <FiX size={14} />
                      </button>
                    </div>
                  ))}
                  <label className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary-bg transition-colors">
                    <FiImage className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">Add Images</span>
                    <input type="file" accept="image/*" multiple onChange={(e) => handleAssetUpload('images', e.target.files)} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="label">Videos</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  {assets.videos.map((vid, index) => (
                    <div key={index} className="relative aspect-video rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
                      <FiVideo className="w-8 h-8 text-gray-400 absolute inset-0 m-auto" />
                      <button type="button" onClick={() => removeAsset('videos', index)} className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full">
                        <FiX size={14} />
                      </button>
                    </div>
                  ))}
                  <label className="aspect-video rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary-bg transition-colors">
                    <FiVideo className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">Add Videos</span>
                    <input type="file" accept="video/*" multiple onChange={(e) => handleAssetUpload('videos', e.target.files)} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="label">Documents</label>
                <div className="space-y-2">
                  {assets.documents.map((doc, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <FiFile className="w-6 h-6 text-gray-400" />
                      <span className="flex-1 text-sm text-gray-700">Document {index + 1}</span>
                      <button type="button" onClick={() => removeAsset('documents', index)} className="p-1 text-gray-400 hover:text-red-500">
                        <FiX size={16} />
                      </button>
                    </div>
                  ))}
                  <label className="flex items-center gap-3 p-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary hover:bg-primary-bg transition-colors">
                    <FiFile className="w-6 h-6 text-gray-400" />
                    <span className="text-sm text-gray-500">Add Documents</span>
                    <input type="file" accept=".pdf,.doc,.docx" multiple onChange={(e) => handleAssetUpload('documents', e.target.files)} className="hidden" />
                  </label>
                </div>
              </div>

              <Textarea
                label="Brand Guidelines"
                name="brandGuidelines"
                value={values.brandGuidelines}
                onChange={handleChange}
                placeholder="Link to brand guidelines document or key guidelines..."
                rows={3}
              />
            </Card.Body>
          </Card>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">Campaign Settings</h2>
            </Card.Header>
            <Card.Body className="space-y-6">
              <div className="space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values['settings.autoMatch']}
                    onChange={(e) => setFieldValue('settings.autoMatch', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Auto-match influencers</p>
                    <p className="text-sm text-gray-500">Automatically suggest matching influencers based on requirements</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values['settings.requireApproval']}
                    onChange={(e) => setFieldValue('settings.requireApproval', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Require approval for applications</p>
                    <p className="text-sm text-gray-500">Manually review and approve influencer applications</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values['settings.allowNegotiation']}
                    onChange={(e) => setFieldValue('settings.allowNegotiation', e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-gray-900">Allow negotiation</p>
                    <p className="text-sm text-gray-500">Let influencers propose their own rates and deliverables</p>
                  </div>
                </label>
              </div>

              <Select
                label="Campaign Visibility"
                name="settings.visibility"
                value={values['settings.visibility']}
                onChange={handleChange}
                options={[
                  { value: 'public', label: 'Public - Anyone can discover and apply' },
                  { value: 'private', label: 'Private - Only invited influencers can apply' },
                  { value: 'invite_only', label: 'Invite Only - Only specific influencers can view' },
                ]}
              />
            </Card.Body>
          </Card>
        )}

        {/* Submit Actions */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 lg:static lg:border-0 lg:p-0 flex justify-end gap-3">
          <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
            <FiArrowLeft size={18} /> Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>Creating... <Loading size="sm" /></>
            ) : (
              <>Publish Campaign <FiSend size={18} /></>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateCampaign;