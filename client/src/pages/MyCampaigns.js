import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { campaignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, Select, Loading, Skeleton } from '../components';
import { formatCurrency, formatDate, formatRelativeTime, cn } from '../utils/helpers';
import {
  FiPlus, FiEdit, FiTrash, FiEye, FiActivity, FiDollarSign,
  FiUsers, FiCalendar, FiFilter, FiSearch, FiGrid, FiList
} from 'react-icons/fi';

const MyCampaigns = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    const fetchCampaigns = async () => {
      setLoading(true);
      try {
        const params = {
          page: pagination.page,
          limit: pagination.limit,
          status: statusFilter || undefined,
        };
        const response = await campaignAPI.getMyCampaigns(params);
        setCampaigns(response.data.campaigns);
        setPagination(prev => ({ ...prev, ...response.data.pagination }));
      } catch (err) {
        console.error('Failed to fetch campaigns:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaigns();
  }, [statusFilter, pagination.page]);

  const handleStatusChange = (status) => {
    setStatusFilter(status);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const statusOptions = [
    { value: '', label: 'All Status' },
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Campaigns</h1>
          <p className="text-gray-500 mt-1">Manage your campaigns</p>
        </div>
        <Link to="/campaigns/create">
          <Button leftIcon={<FiPlus size={18} />}>Create Campaign</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          options={statusOptions}
          className="w-full sm:w-48"
        />
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('grid')}
            className={cn('p-2 rounded-lg', viewMode === 'grid' ? 'bg-primary-bg text-primary' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100')}
          >
            <FiGrid size={20} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn('p-2 rounded-lg', viewMode === 'list' ? 'bg-primary-bg text-primary' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100')}
          >
            <FiList size={20} />
          </button>
        </div>
      </div>

      {/* Campaigns */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card className="text-center py-12">
          <FiActivity className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns yet</h3>
          <p className="text-gray-500 mb-6">Create your first campaign to get started</p>
          <Link to="/campaigns/create">
            <Button leftIcon={<FiPlus size={18} />}>Create Campaign</Button>
          </Link>
        </Card>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {campaigns.map(campaign => (
                <MyCampaignCard key={campaign._id} campaign={campaign} />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.map(campaign => (
                <MyCampaignListItem key={campaign._id} campaign={campaign} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                disabled={pagination.page === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                  let pageNum;
                  if (pagination.pages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.pages - 2) {
                    pageNum = pagination.pages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPagination(p => ({ ...p, page: pageNum }))}
                      className={cn(
                        'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
                        pagination.page === pageNum
                          ? 'bg-primary text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.pages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const MyCampaignCard = ({ campaign }) => {
  const daysRemaining = campaign.daysRemaining;

  return (
    <Link to={`/campaigns/${campaign._id}`} className="block">
      <Card hover className="h-full flex flex-col">
        <div className="relative aspect-video bg-gray-100 rounded-t-lg overflow-hidden">
          {campaign.assets?.images?.[0] ? (
            <img src={campaign.assets.images[0]} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <FiGrid className="w-12 h-12" />
            </div>
          )}
          <div className="absolute top-3 right-3">
            <StatusBadge status={campaign.status} size="sm" />
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{campaign.title}</h3>
          <p className="text-gray-500 text-sm mb-3 line-clamp-2 flex-1">{campaign.shortDescription || campaign.description?.slice(0, 100)}</p>

          <div className="flex flex-wrap gap-2 mb-4">
            {campaign.category && <Badge variant="outline" size="xs">{campaign.category}</Badge>}
            {campaign.tags?.map(tag => (
              <Badge key={tag} variant="default" size="xs">{tag}</Badge>
            ))}
          </div>

          <div className="space-y-2 mb-4 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Budget</span>
              <span className="font-medium text-primary">{formatCurrency(campaign.budget?.total)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Timeline</span>
              <span className="font-medium text-gray-900">
                {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}
              </span>
            </div>
            {daysRemaining !== null && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Time Left</span>
                <span className="font-semibold text-gray-900">{daysRemaining} days</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Applications</span>
              <span className="font-medium text-gray-900">{campaign.analytics?.applications || 0}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Matches</span>
              <span className="font-medium text-gray-900">{campaign.analytics?.matches || 0}</span>
            </div>
          </div>

          <div className="flex gap-2 pt-3 border-t border-gray-100">
            <Link to={`/campaigns/${campaign._id}/edit`} className="btn btn-secondary btn-sm flex-1 text-center">
              <FiEdit size={16} /> Edit
            </Link>
            <Link to={`/campaigns/${campaign._id}`} className="btn btn-primary btn-sm flex-1 text-center">
              <FiEye size={16} /> View
            </Link>
          </div>
        </div>
      </Card>
    </Link>
  );
};

const MyCampaignListItem = ({ campaign }) => {
  const daysRemaining = campaign.daysRemaining;

  return (
    <Link to={`/campaigns/${campaign._id}`} className="block">
      <Card hover padding="none">
        <div className="p-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {campaign.assets?.images?.[0] ? (
                <img src={campaign.assets.images[0]} alt="" className="w-full h-full object-cover" />
              ) : (
                <FiGrid className="w-8 h-8 text-gray-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h3 className="font-semibold text-gray-900">{campaign.title}</h3>
                  <p className="text-sm text-gray-500 truncate">{campaign.shortDescription || campaign.description?.slice(0, 80)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={campaign.status} size="sm" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {campaign.category && <Badge variant="outline" size="xs">{campaign.category}</Badge>}
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1 text-primary font-medium">
                  <FiDollarSign className="w-4 h-4" />
                  {formatCurrency(campaign.budget?.total)}
                </span>
                <span className="flex items-center gap-1">
                  <FiCalendar className="w-4 h-4" />
                  {formatDate(campaign.startDate)} - {formatDate(campaign.endDate)}
                </span>
                {daysRemaining !== null && (
                  <span className="flex items-center gap-1">
                    <FiClock className="w-4 h-4" />
                    {daysRemaining}d left
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <FiUsers className="w-4 h-4" />
                  {campaign.analytics?.applications || 0} apps
                </span>
                <span className="flex items-center gap-1">
                  <FiHeart className="w-4 h-4" />
                  {campaign.analytics?.matches || 0} matches
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to={`/campaigns/${campaign._id}/edit`} className="btn btn-secondary btn-sm">
                <FiEdit size={16} />
              </Link>
              <Link to={`/campaigns/${campaign._id}`} className="btn btn-primary btn-sm">
                <FiEye size={16} />
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </Link>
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

export default MyCampaigns;