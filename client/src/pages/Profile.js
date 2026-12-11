import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { userAPI, campaignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, Avatar, Loading, Skeleton } from '../components';
import { formatCurrency, formatDate, formatRelativeTime, getInitials, cn, formatCompactNumber } from '../utils/helpers';
import {
  FiEdit, FiUser, FiBriefcase, FiHeart, FiStar, FiDollarSign,
  FiCalendar, FiMapPin, FiGlobe, FiInstagram, FiYoutube, FiTwitter,
  FiMail, FiSettings, FiArrowLeft, FiExternalLink, FiCheck, FiAward
} from 'react-icons/fi';

const Profile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [campaigns, setCampaigns] = useState([]);
  const [matches, setMatches] = useState([]);

  const isOwnProfile = !id || id === currentUser?._id;
  const targetUserId = id || currentUser?._id;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const [profileRes, campaignsRes, matchesRes] = await Promise.all([
          userAPI.getProfile(targetUserId),
          isOwnProfile && currentUser?.role === 'sponsor' ? campaignAPI.getMyCampaigns({ limit: 5 }) : Promise.resolve({ data: { campaigns: [] } }),
          isOwnProfile && currentUser?.role === 'influencer' ? campaignAPI.getMyMatches({ limit: 5 }) : Promise.resolve({ data: { matches: [] } }),
        ]);
        setProfile(profileRes.data.user);
        if (campaignsRes.data?.campaigns) setCampaigns(campaignsRes.data.campaigns);
        if (matchesRes.data?.matches) setMatches(matchesRes.data.matches);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [targetUserId, currentUser]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: FiUser },
    { id: 'campaigns', label: 'Campaigns', icon: FiGrid, show: currentUser?.role === 'sponsor' },
    { id: 'matches', label: 'Matches', icon: FiHeart, show: currentUser?.role === 'influencer' },
    { id: 'analytics', label: 'Analytics', icon: FiAward, show: isOwnProfile },
  ].filter(t => !t.show || t.show);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <Skeleton variant="card" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton variant="card" />
          </div>
          <Skeleton variant="card" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile not found</h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </Card>
    );
  }

  if (!profile) return null;

  const platformIcons = {
    Instagram: FiInstagram,
    YouTube: FiYoutube,
    Twitter: FiTwitter,
  };

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <Card className="overflow-hidden">
        <div className="relative h-48 bg-gradient-to-r from-primary to-primary-dark" />
        <div className="p-6 pb-0">
          <div className="flex flex-col md:flex-row md:items-end gap-6 relative -mt-16 mb-6">
            <Avatar
              src={profile.avatar}
              name={`${profile.firstName} ${profile.lastName}`}
              size="2xl"
              className="bg-white p-1"
            />
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {profile.firstName} {profile.lastName}
                  </h1>
                  <p className="text-gray-500 capitalize">@{profile.username}</p>
                </div>
                {profile.verification?.isVerified && (
                  <Badge variant="success" dot>
                    <FiCheck className="w-3 h-3" /> Verified
                  </Badge>
                )}
                {profile.role === 'sponsor' && (
                  <Badge variant="primary" dot>
                    <FiBriefcase className="w-3 h-3" /> Sponsor
                  </Badge>
                )}
                {profile.role === 'influencer' && (
                  <Badge variant="purple" dot>
                    <FiHeart className="w-3 h-3" /> Influencer
                  </Badge>
                )}
              </div>
              {profile.bio && (
                <p className="text-gray-600 mt-2 max-w-2xl">{profile.bio}</p>
              )}
            </div>
            {isOwnProfile && (
              <Link to="/profile/edit" className="btn btn-secondary ml-auto">
                <FiEdit size={18} /> Edit Profile
              </Link>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{profile.metrics?.totalCampaigns || 0}</p>
              <p className="text-sm text-gray-500">Total Campaigns</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{profile.metrics?.completedCampaigns || 0}</p>
              <p className="text-sm text-gray-500">Completed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">
                {profile.metrics?.averageRating ? profile.metrics.averageRating.toFixed(1) : 'N/A'}
              </p>
              <p className="text-sm text-gray-500">Avg Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">
                {profile.metrics?.totalEarnings ? formatCurrency(profile.metrics.totalEarnings) : 'N/A'}
              </p>
              <p className="text-sm text-gray-500">Total Earnings</p>
            </div>
          </div>
        </div>

        {/* Contact & Social */}
        <div className="px-6 pb-6">
          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            {profile.location?.city && (
              <span className="flex items-center gap-1">
                <FiMapPin className="w-4 h-4" />
                {profile.location.city}{profile.location.country && `, ${profile.location.country}`}
              </span>
            )}
            {profile.website && (
              <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                <FiGlobe className="w-4 h-4" />
                Website
              </a>
            )}
            {profile.email && isOwnProfile && (
              <span className="flex items-center gap-1">
                <FiMail className="w-4 h-4" />
                {profile.email}
              </span>
            )}
          </div>

          {profile.socialLinks && Object.keys(profile.socialLinks).length > 0 && (
            <div className="flex flex-wrap gap-3 mt-4">
              {Object.entries(profile.socialLinks).map(([platform, handle]) => {
                if (!handle) return null;
                const Icon = platformIcons[platform];
                return (
                  <a
                    key={platform}
                    href={`https://${platform.toLowerCase()}.com/${handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-primary transition-colors"
                  >
                    {Icon && <Icon className="w-4 h-4" />}
                    @{handle}
                  </a>
                );
              })}
            </div>
          )}

          {profile.role === 'influencer' && profile.platforms?.length && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h3 className="font-medium text-gray-900 mb-3">Social Platforms</h3>
              <div className="space-y-2">
                {profile.platforms.map((platform, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <span className="w-8 h-8 rounded-full bg-primary-bg text-primary flex items-center justify-center text-sm font-medium">
                      {platform.platform.charAt(0)}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{platform.platform}</p>
                      <p className="text-sm text-gray-500">
                        @{platform.handle} • {platform.followers?.toLocaleString()} followers
                        {platform.engagementRate && ` • ${platform.engagementRate}% engagement`}
                      </p>
                    </div>
                    {platform.verified && (
                      <Badge variant="success" size="xs" dot>
                        <FiCheck className="w-3 h-3" /> Verified
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Tabs */}
      <Card>
        <Card.Header>
          <nav className="flex gap-1" aria-label="Profile tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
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
        </Card.Header>
        <Card.Body padding="none">
          {activeTab === 'overview' && (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile.role === 'sponsor' && (
                  <>
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FiBriefcase className="w-5 h-5" /> Company Info
                      </h3>
                      <dl className="space-y-3 text-sm">
                        {profile.companyName && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Company</dt>
                            <dd className="font-medium text-gray-900">{profile.companyName}</dd>
                          </div>
                        )}
                        {profile.companySize && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Size</dt>
                            <dd className="font-medium text-gray-900">{profile.companySize}</dd>
                          </div>
                        )}
                        {profile.industry && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Industry</dt>
                            <dd className="font-medium text-gray-900">{profile.industry}</dd>
                          </div>
                        )}
                        {profile.budgetRange?.min && profile.budgetRange?.max && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">Budget Range</dt>
                            <dd className="font-medium text-gray-900">
                              {formatCurrency(profile.budgetRange.min)} - {formatCurrency(profile.budgetRange.max)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FiTag className="w-5 h-5" /> Preferences
                      </h3>
                      <dl className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-gray-500">Preferred Categories</dt>
                          <dd className="font-medium text-gray-900">
                            {profile.preferences?.preferredCategories?.join(', ') || 'None set'}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-gray-500">Minimum Budget</dt>
                          <dd className="font-medium text-gray-900">
                            {profile.preferences?.minimumBudget ? formatCurrency(profile.preferences.minimumBudget) : 'Not set'}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-gray-500">Auto-accept Matches</dt>
                          <dd className="font-medium text-gray-900">
                            {profile.preferences?.autoAcceptMatches ? 'Yes' : 'No'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </>
                )}

                {profile.role === 'influencer' && (
                  <>
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FiHeart className="w-5 h-5" /> Niches
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {profile.niches?.map(niche => (
                          <Badge key={niche} variant="default">{niche}</Badge>
                        ))}
                        {(!profile.niches?.length) && <span className="text-gray-500">None set</span>}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <FiAward className="w-5 h-5" /> Metrics
                      </h3>
                      <dl className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-gray-500">Response Rate</dt>
                          <dd className="font-medium text-gray-900">{profile.metrics?.responseRate || 100}%</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-gray-500">Avg Response Time</dt>
                          <dd className="font-medium text-gray-900">
                            {profile.metrics?.averageResponseTime ? `${profile.metrics.averageResponseTime}h` : 'N/A'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'campaigns' && (
            <div className="p-6">
              {campaigns.length === 0 ? (
                <div className="text-center py-8">
                  <FiGrid className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500">No campaigns yet</p>
                  <Link to="/campaigns/create" className="mt-4 inline-block">
                    <Button leftIcon={<FiPlus size={18} />}>Create Campaign</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {campaigns.map(campaign => (
                    <Link key={campaign._id} to={`/campaigns/${campaign._id}`} className="block">
                      <Card hover padding="none">
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900">{campaign.title}</h3>
                              <p className="text-sm text-gray-500 truncate">{campaign.shortDescription || campaign.description?.slice(0, 80)}</p>
                            </div>
                            <StatusBadge status={campaign.status} size="sm" />
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                            <span className="flex items-center gap-1 text-primary font-medium">
                              <FiDollarSign className="w-4 h-4" />
                              {formatCurrency(campaign.budget?.total)}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiCalendar className="w-4 h-4" />
                              {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiUsers className="w-4 h-4" />
                              {campaign.analytics?.applications || 0} apps
                            </span>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="p-6">
              {matches.length === 0 ? (
                <div className="text-center py-8">
                  <FiHeart className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500">No matches yet</p>
                  <Link to="/campaigns/discover" className="mt-4 inline-block">
                    <Button leftIcon={<FiSearch size={18} />}>Discover Campaigns</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {matches.map(match => (
                    <Link key={match._id} to={`/campaigns/${match.campaign?._id}`} className="block">
                      <Card hover padding="none">
                        <div className="p-4">
                          <div className="flex items-center gap-4">
                            <Avatar
                              src={match.campaign?.sponsor?.avatar}
                              name={match.campaign?.sponsor?.companyName}
                              size="lg"
                            />
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900">{match.campaign?.title}</h3>
                              <p className="text-sm text-gray-500">{match.campaign?.sponsor?.companyName}</p>
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                <StatusBadge status={match.status} size="xs" />
                                {match.contract?.compensation && (
                                  <span className="flex items-center gap-1 text-success font-medium">
                                    <FiDollarSign className="w-4 h-4" />
                                    {formatCurrency(match.contract.compensation)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <FiExternalLink className="text-gray-400" />
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && isOwnProfile && (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <Card>
                  <Card.Body className="text-center py-4">
                    <p className="text-3xl font-bold text-primary">{profile.metrics?.totalCampaigns || 0}</p>
                    <p className="text-gray-500">Total Campaigns</p>
                  </Card.Body>
                </Card>
                <Card>
                  <Card.Body className="text-center py-4">
                    <p className="text-3xl font-bold text-success">{profile.metrics?.completedCampaigns || 0}</p>
                    <p className="text-gray-500">Completed</p>
                  </Card.Body>
                </Card>
                <Card>
                  <Card.Body className="text-center py-4">
                    <p className="text-3xl font-bold text-warning">{profile.metrics?.totalEarnings ? formatCurrency(profile.metrics.totalEarnings) : '$0'}</p>
                    <p className="text-gray-500">Total Earnings</p>
                  </Card.Body>
                </Card>
              </div>

              <Card>
                <Card.Header>
                  <h3 className="font-semibold text-gray-900">Profile Completion</h3>
                </Card.Header>
                <Card.Body>
                  <div className="space-y-4">
                    {[
                      { label: 'Basic Info', complete: !!(profile.firstName && profile.lastName && profile.bio) },
                      { label: 'Avatar', complete: !!profile.avatar },
                      { label: 'Location', complete: !!profile.location?.city },
                      { label: 'Social Links', complete: !!(profile.socialLinks?.instagram || profile.socialLinks?.twitter || profile.socialLinks?.youtube) },
                      { label: 'Website', complete: !!profile.website },
                      { label: profile.role === 'sponsor' ? 'Company Info' : 'Platforms', complete: profile.role === 'sponsor' ? !!(profile.companyName && profile.industry) : !!(profile.platforms?.length) },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between">
                        <span className="text-gray-600">{item.label}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${item.complete ? 'bg-success' : 'bg-gray-300'}`} style={{ width: item.complete ? '100%' : '0%' }} />
                          </div>
                          <span className="text-sm font-medium">{item.complete ? 'Complete' : 'Incomplete'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card.Body>
              </Card>
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

const StatusBadge = ({ status, size = 'md' }) => {
  const statusConfig = {
    draft: { label: 'Draft', variant: 'default' },
    published: { label: 'Published', variant: 'info' },
    active: { label: 'Active', variant: 'success' },
    paused: { label: 'Paused', variant: 'warning' },
    completed: { label: 'Completed', variant: 'purple' },
    cancelled: { label: 'Cancelled', variant: 'error' },
    pending: { label: 'Pending', variant: 'warning' },
    reviewing: { label: 'Reviewing', variant: 'info' },
    shortlisted: { label: 'Shortlisted', variant: 'purple' },
    accepted: { label: 'Accepted', variant: 'success' },
    rejected: { label: 'Rejected', variant: 'error' },
    withdrawn: { label: 'Withdrawn', variant: 'default' },
    matched: { label: 'Matched', variant: 'primary' },
    contracted: { label: 'Contracted', variant: 'purple' },
  };
  const config = statusConfig[status] || { label: status, variant: 'default' };
  return <Badge variant={config.variant} size={size}>{config.label}</Badge>;
};

export default Profile;