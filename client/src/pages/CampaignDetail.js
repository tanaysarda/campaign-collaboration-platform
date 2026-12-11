import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { campaignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, Avatar, Modal, Loading, Skeleton } from '../components';
import { formatCurrency, formatDate, formatRelativeTime, getInitials, cn } from '../utils/helpers';
import {
  FiArrowLeft, FiUser, FiDollarSign, FiCalendar, FiClock,
  FiMapPin, FiTag, FiExternalLink, FiMessageSquare, FiHeart,
  FiCheck, FiX, FiEdit, FiTrash, FiShare, FiDownload,
  FiImage, FiVideo, FiFile, FiStar, FiUsers
} from 'react-icons/fi';

const CampaignDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applicationData, setApplicationData] = useState({
    coverLetter: '',
    proposedRate: '',
    proposedDeliverables: [],
  });

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        setLoading(true);
        const response = await campaignAPI.getById(id);
        setCampaign(response.data.campaign);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load campaign');
      } finally {
        setLoading(false);
      }
    };
    fetchCampaign();
  }, [id]);

  const isOwner = user?.role === 'sponsor' && campaign?.sponsor?._id === user?.id;
  const isApplied = campaign?.applications?.some(a => a.influencer?._id === user?.id);
  const isMatched = campaign?.matches?.some(m => m.influencer?._id === user?.id);
  const canApply = user?.role === 'influencer' && !isApplied && !isMatched && campaign?.status === 'published';

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await campaignAPI.apply(id, {
        coverLetter: applicationData.coverLetter,
        proposedRate: applicationData.proposedRate ? parseFloat(applicationData.proposedRate) : undefined,
        proposedDeliverables: applicationData.proposedDeliverables,
      });
      setShowApplyModal(false);
      setApplicationData({ coverLetter: '', proposedRate: '', proposedDeliverables: [] });
      // Refresh campaign data
      const response = await campaignAPI.getById(id);
      setCampaign(response.data.campaign);
    } catch (err) {
      console.error('Failed to apply:', err);
    }
  };

  const handleDeliverableSubmit = async (deliverableId, content, mediaUrls) => {
    try {
      // This would call the API to submit deliverable
      console.log('Submit deliverable:', deliverableId, content, mediaUrls);
    } catch (err) {
      console.error('Failed to submit deliverable:', err);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <Skeleton variant="card" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton variant="card" />
          <div className="lg:col-span-2 space-y-6">
            <Skeleton variant="card" />
            <Skeleton variant="card" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-12">
        <FiX className="w-16 h-16 mx-auto text-red-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Campaign not found</h3>
        <p className="text-gray-500 mb-6">{error}</p>
        <Link to="/campaigns">
          <Button variant="secondary" leftIcon={<FiArrowLeft size={18} />}>Back to Campaigns</Button>
        </Link>
      </Card>
    );
  }

  if (!campaign) return null;

  const sponsor = campaign.sponsor;
  const daysRemaining = campaign.daysRemaining;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          aria-label="Go back"
        >
          <FiArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={campaign.status} />
            {campaign.featured && <Badge variant="primary" size="xs">Featured</Badge>}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{campaign.title}</h1>
        </div>
        <div className="flex gap-2">
          {isOwner && (
            <>
              <Link to={`/campaigns/${id}/edit`}>
                <Button variant="secondary" leftIcon={<FiEdit size={18} />}>Edit</Button>
              </Link>
              <Button variant="danger" leftIcon={<FiTrash size={18} />}>Delete</Button>
            </>
          )}
          <Button variant="secondary" leftIcon={<FiShare size={18} />}>Share</Button>
        </div>
      </div>

      {/* Hero Image */}
      {campaign.assets?.images?.[0] && (
        <div className="relative aspect-video rounded-xl overflow-hidden">
          <img
            src={campaign.assets.images[0]}
            alt={campaign.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex flex-wrap gap-2">
              {campaign.category && <Badge variant="primary">{campaign.category}</Badge>}
              {campaign.tags?.map(tag => (
                <Badge key={tag} variant="outline" size="sm">{tag}</Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900">About this Campaign</h2>
            </Card.Header>
            <Card.Body>
              <div className="prose prose-gray max-w-none">
                <p className="text-gray-600 whitespace-pre-wrap">{campaign.description}</p>
              </div>
            </Card.Body>
          </Card>

          {/* Requirements */}
          <Card>
            <Card.Header>
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FiTag size={20} /> Requirements
              </h2>
            </Card.Header>
            <Card.Body>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {campaign.requirements?.niches?.length && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Preferred Niches</h3>
                    <div className="flex flex-wrap gap-2">
                      {campaign.requirements.niches.map(niche => (
                        <Badge key={niche} variant="default">{niche}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {campaign.requirements?.platforms?.length && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Required Platforms</h3>
                    <div className="space-y-2">
                      {campaign.requirements.platforms.map((platform, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <span className="w-8 h-8 rounded-full bg-primary-bg text-primary flex items-center justify-center text-sm font-medium">
                            {platform.platform.charAt(0)}
                          </span>
                          <div>
                            <p className="font-medium text-gray-900">{platform.platform}</p>
                            <p className="text-sm text-gray-500">
                              {platform.minFollowers && `Min ${platform.minFollowers.toLocaleString()} followers`}
                              {platform.minEngagementRate && ` • Min ${platform.minEngagementRate}% engagement`}
                              {platform.contentTypes?.length && ` • ${platform.contentTypes.join(', ')}`}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {campaign.requirements?.locations?.length && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Target Locations</h3>
                    <div className="flex flex-wrap gap-2">
                      {campaign.requirements.locations.map(loc => (
                        <Badge key={loc} variant="outline" size="sm">
                          <FiMapPin className="w-3 h-3" /> {loc}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {campaign.requirements?.languages?.length && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Languages</h3>
                    <div className="flex flex-wrap gap-2">
                      {campaign.requirements.languages.map(lang => (
                        <Badge key={lang} variant="outline" size="sm">{lang}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {campaign.deliverables?.length && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="font-medium text-gray-900 mb-4">Deliverables</h3>
                  <div className="space-y-3">
                    {campaign.deliverables.map((deliverable, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900">{deliverable.title}</h4>
                              <StatusBadge status={deliverable.status} size="xs" />
                            </div>
                            <p className="text-sm text-gray-500">{deliverable.description}</p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <FiImage className="w-4 h-4" />
                                {deliverable.platform}
                              </span>
                              {deliverable.dueDate && (
                                <span className="flex items-center gap-1">
                                  <FiCalendar className="w-4 h-4" />
                                  Due {formatDate(deliverable.dueDate)}
                                </span>
                              )}
                            </div>
                          </div>
                          {user?.role === 'influencer' && deliverable.status === 'pending' && (
                            <Button size="sm" variant="outline">Submit</Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>

          {/* Applications */}
          {isOwner && campaign.applications?.length && (
            <Card>
              <Card.Header>
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FiUsers size={20} /> Applications ({campaign.applications.length})
                </h2>
              </Card.Header>
              <Card.Body padding="none">
                <div className="divide-y divide-gray-100">
                  {campaign.applications.map((application) => (
                    <ApplicationItem key={application._id} application={application} campaign={campaign} />
                  ))}
                </div>
              </Card.Body>
            </Card>
          )}

          {/* Matches */}
          {campaign.matches?.length && (
            <Card>
              <Card.Header>
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FiHeart size={20} /> Matched Influencers ({campaign.matches.length})
                </h2>
              </Card.Header>
              <Card.Body padding="none">
                <div className="divide-y divide-gray-100">
                  {campaign.matches.map((match) => (
                    <MatchItem key={match._id} match={match} campaign={campaign} />
                  ))}
                </div>
              </Card.Body>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Campaign Info Card */}
          <Card>
            <Card.Body padding="none">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={sponsor?.avatar}
                    name={sponsor?.companyName || `${sponsor?.firstName} ${sponsor?.lastName}`}
                    size="xl"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {sponsor?.companyName || `${sponsor?.firstName} ${sponsor?.lastName}`}
                    </h3>
                    <p className="text-sm text-gray-500 capitalize">{sponsor?.role}</p>
                    {sponsor?.verification?.isVerified && (
                      <span className="inline-flex items-center gap-1 text-sm text-green-600 mt-1">
                        <FiCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Total Budget</span>
                  <span className="font-semibold text-lg text-primary">{formatCurrency(campaign.budget?.total)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Payment Terms</span>
                  <span className="font-medium text-gray-900 capitalize">{campaign.budget?.paymentTerms}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Timeline</span>
                  <span className="font-medium text-gray-900">
                    {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}
                  </span>
                </div>
                {daysRemaining !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Time Remaining</span>
                    <span className="font-semibold text-gray-900">{daysRemaining} days</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Applications</span>
                  <span className="font-medium text-gray-900">{campaign.analytics?.applications || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Matches</span>
                  <span className="font-medium text-gray-900">{campaign.analytics?.matches || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Views</span>
                  <span className="font-medium text-gray-900">{(campaign.analytics?.views || 0).toLocaleString()}</span>
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* Action Buttons */}
          <Card>
            <Card.Body className="space-y-3">
              {canApply && (
                <Button
                  fullWidth
                  leftIcon={<FiMessageSquare size={18} />}
                  onClick={() => setShowApplyModal(true)}
                >
                  Apply to Campaign
                </Button>
              )}
              {isApplied && (
                <Button fullWidth variant="secondary" disabled>
                  <FiClock size={18} /> Application Pending
                </Button>
              )}
              {isMatched && (
                <Button fullWidth variant="success" disabled>
                  <FiCheck size={18} /> Matched - Active
                </Button>
              )}
              {user?.role === 'sponsor' && !isOwner && (
                <Button fullWidth variant="secondary" leftIcon={<FiHeart size={18} />}>
                  Save Campaign
                </Button>
              )}
              {sponsor && (
                <Link to={`/profile/${sponsor._id}`}>
                  <Button fullWidth variant="outline" leftIcon={<FiUser size={18} />}>
                    View Sponsor Profile
                  </Button>
                </Link>
              )}
            </Card.Body>
          </Card>

          {/* Share */}
          <Card>
            <Card.Header>
              <h3 className="font-semibold text-gray-900">Share Campaign</h3>
            </Card.Header>
            <Card.Body>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" leftIcon={<FiExternalLink size={16} />}>Copy Link</Button>
                <Button variant="secondary" size="sm" leftIcon={<FiDownload size={16} />}>Download PDF</Button>
              </div>
            </Card.Body>
          </Card>
        </div>
      </div>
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
  };
  const config = statusConfig[status] || { label: status, variant: 'default' };
  return <Badge variant={config.variant} size={size}>{config.label}</Badge>;
};

const ApplicationItem = ({ application, campaign }) => {
  const influencer = application.influencer;
  const [showActions, setShowActions] = useState(false);

  return (
    <div className="p-4 hover:bg-gray-50">
      <div className="flex items-start gap-4">
        <Avatar src={influencer?.avatar} name={`${influencer?.firstName} ${influencer?.lastName}`} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-2">
            <div>
              <h4 className="font-semibold text-gray-900">{influencer?.firstName} {influencer?.lastName}</h4>
              <p className="text-sm text-gray-500">@{influencer?.username}</p>
            </div>
            <StatusBadge status={application.status} size="sm" />
          </div>
          {application.coverLetter && (
            <p className="text-gray-600 mb-2">{application.coverLetter}</p>
          )}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            {application.proposedRate && (
              <span className="flex items-center gap-1">
                <FiDollarSign className="w-4 h-4" />
                {application.proposedRate}/campaign
              </span>
            )}
            <span className="flex items-center gap-1">
              <FiClock className="w-4 h-4" />
              Applied {formatRelativeTime(application.appliedAt)}
            </span>
            {influencer?.platforms?.[0] && (
              <span className="flex items-center gap-1">
                <FiUsers className="w-4 h-4" />
                {influencer.platforms[0].followers?.toLocaleString()} followers
              </span>
            )}
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <FiMoreVertical size={20} />
          </button>
          {showActions && (
            <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
              {application.status === 'pending' && (
                <>
                  <button className="w-full px-4 py-2 text-left text-sm text-green-600 hover:bg-gray-50">Accept</button>
                  <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50">Reject</button>
                </>
              )}
              <button className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50">View Profile</button>
              <button className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50">Message</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MatchItem = ({ match, campaign }) => {
  const influencer = match.influencer;

  return (
    <div className="p-4 hover:bg-gray-50">
      <div className="flex items-center gap-4">
        <Avatar src={influencer?.avatar} name={`${influencer?.firstName} ${influencer?.lastName}`} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4 mb-1">
            <h4 className="font-semibold text-gray-900">{influencer?.firstName} {influencer?.lastName}</h4>
            <StatusBadge status={match.status} size="sm" />
          </div>
          <p className="text-sm text-gray-500">@{influencer?.username}</p>
          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
            {match.contract?.compensation && (
              <span className="flex items-center gap-1 font-medium text-success">
                <FiDollarSign className="w-4 h-4" />
                {formatCurrency(match.contract.compensation)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <FiCalendar className="w-4 h-4" />
              Matched {formatRelativeTime(match.matchedAt)}
            </span>
          </div>
        </div>
        <Button size="sm" variant="outline">Message</Button>
      </div>
    </div>
  );
};

const ApplyModal = ({ isOpen, onClose, onSubmit, campaign }) => {
  const [formData, setFormData] = useState({
    coverLetter: '',
    proposedRate: '',
    proposedDeliverables: '',
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Apply to Campaign"
      description={`Apply to "${campaign?.title}"`}
      size="lg"
    >
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(formData); }} className="space-y-4">
        <div>
          <label className="label">Cover Letter</label>
          <textarea
            value={formData.coverLetter}
            onChange={(e) => setFormData(prev => ({ ...prev, coverLetter: e.target.value }))}
            rows={5}
            className="input"
            placeholder="Tell the sponsor why you're a great fit for this campaign..."
            required
          />
        </div>
        <div>
          <label className="label">Proposed Rate (optional)</label>
          <input
            type="number"
            value={formData.proposedRate}
            onChange={(e) => setFormData(prev => ({ ...prev, proposedRate: e.target.value }))}
            className="input"
            placeholder="e.g., 500"
            min="0"
          />
        </div>
        <div>
          <label className="label">Proposed Deliverables (optional)</label>
          <textarea
            value={formData.proposedDeliverables}
            onChange={(e) => setFormData(prev => ({ ...prev, proposedDeliverables: e.target.value }))}
            rows={3}
            className="input"
            placeholder="List what you'll deliver and when..."
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" leftIcon={<FiMessageSquare size={18} />}>Submit Application</Button>
        </div>
      </form>
    </Modal>
  );
};

export default CampaignDetail;