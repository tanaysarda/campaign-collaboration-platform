import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { campaignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, Input, Select, Loading, Skeleton } from '../components';
import { formatCurrency, formatDate, formatRelativeTime, cn } from '../utils/helpers';
import {
  FiSearch, FiFilter, FiX, FiGrid, FiList, FiHeart,
  FiDollarSign, FiCalendar, FiClock, FiUsers, FiMapPin,
  FiArrowRight, FiExternalLink
} from 'react-icons/fi';

const DiscoverCampaigns = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 0 });
  const [filters, setFilters] = useState({
    search: '',
    niche: '',
    platform: '',
    minBudget: '',
    maxBudget: '',
    sort: '-createdAt',
  });
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchCampaigns = async () => {
      setLoading(true);
      try {
        const params = {
          page: pagination.page,
          limit: pagination.limit,
          ...filters,
        };
        Object.keys(params).forEach(key => {
          if (params[key] === '' || params[key] === null || params[key] === undefined) {
            delete params[key];
          }
        });
        const response = await campaignAPI.discover(params);
        setCampaigns(response.data.campaigns);
        setPagination(prev => ({ ...prev, ...response.data.pagination }));
      } catch (err) {
        console.error('Failed to fetch campaigns:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaigns();
  }, [filters, pagination.page]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSearch = (e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      niche: '',
      platform: '',
      minBudget: '',
      maxBudget: '',
      sort: '-createdAt',
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const hasActiveFilters = Object.values(filters).some(v => v && v !== '-createdAt');

  const niches = [
    'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
    'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Lifestyle',
    'Parenting', 'Sports', 'Home & Decor', 'Automotive', 'Other'
  ];

  const platforms = ['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast'];

  const sortOptions = [
    { value: '-createdAt', label: 'Newest' },
    { value: 'createdAt', label: 'Oldest' },
    { value: '-budget.total', label: 'Highest Budget' },
    { value: 'budget.total', label: 'Lowest Budget' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discover Campaigns</h1>
          <p className="text-gray-500 mt-1">Find collaboration opportunities that match your profile</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" leftIcon={<FiFilter size={18} />} onClick={() => setShowFilters(!showFilters)}>
            Filters {hasActiveFilters && <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary-bg text-primary rounded-full">{Object.values(filters).filter(v => v).length}</span>}
          </Button>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={filters.search}
            onChange={handleSearch}
            placeholder="Search campaigns..."
            className="input pl-10"
          />
        </div>
        <Select
          value={filters.sort}
          onChange={(e) => handleFilterChange('sort', e.target.value)}
          options={sortOptions}
          className="w-full sm:w-48"
        />
        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={clearFilters} leftIcon={<FiX size={16} />}>
            Clear
          </Button>
        )}
      </form>

      {/* Advanced Filters */}
      {showFilters && (
        <Card className="border-primary border">
          <Card.Body className="pt-0">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 pb-4">
              <Input
                label="Niche"
                placeholder="All niches"
                value={filters.niche}
                onChange={(e) => handleFilterChange('niche', e.target.value)}
                list="niches"
              />
              <datalist id="niches">
                {niches.map(n => <option key={n} value={n} />)}
              </datalist>

              <Select
                label="Platform"
                value={filters.platform}
                onChange={(e) => handleFilterChange('platform', e.target.value)}
                options={[{ value: '', label: 'All platforms' }, ...platforms.map(p => ({ value: p, label: p }))]}
              />

              <Input
                label="Min Budget"
                type="number"
                placeholder="0"
                value={filters.minBudget}
                onChange={(e) => handleFilterChange('minBudget', e.target.value)}
              />

              <Input
                label="Max Budget"
                type="number"
                placeholder="No limit"
                value={filters.maxBudget}
                onChange={(e) => handleFilterChange('maxBudget', e.target.value)}
              />

              <div className="flex items-end">
                <Button variant="outline" onClick={clearFilters} className="w-full">
                  Clear All
                </Button>
              </div>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Campaigns Grid/List */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {pagination.total} campaign{pagination.total !== 1 ? 's' : ''} found
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('grid')}
            className={cn('p-2 rounded-lg', viewMode === 'grid' ? 'bg-primary-bg text-primary' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100')}
            aria-label="Grid view"
          >
            <FiGrid size={20} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn('p-2 rounded-lg', viewMode === 'list' ? 'bg-primary-bg text-primary' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100')}
            aria-label="List view"
          >
            <FiList size={20} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card className="text-center py-12">
          <FiSearch className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns found</h3>
          <p className="text-gray-500 mb-6">Try adjusting your filters or search terms</p>
          <Button variant="outline" onClick={clearFilters}>Clear all filters</Button>
        </Card>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {campaigns.map(campaign => (
                <DiscoverCampaignCard key={campaign._id} campaign={campaign} />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.map(campaign => (
                <DiscoverCampaignListItem key={campaign._id} campaign={campaign} />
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

const DiscoverCampaignCard = ({ campaign }) => {
  const sponsor = campaign.sponsor;
  const daysRemaining = campaign.daysRemaining;
  const isApplied = campaign.applications?.some(a => a.influencer?._id === user?._id);
  const isMatched = campaign.matches?.some(m => m.influencer?._id === user?._id);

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
          {isMatched && (
            <div className="absolute top-3 left-3">
              <Badge variant="success" size="sm"><FiHeart className="w-3 h-3 mr-1" /> Matched</Badge>
            </div>
          )}
          {isApplied && !isMatched && (
            <div className="absolute top-3 left-3">
              <Badge variant="warning" size="sm"><FiClock className="w-3 h-3 mr-1" /> Applied</Badge>
            </div>
          )}
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <Avatar
              src={sponsor?.avatar}
              name={sponsor?.companyName || `${sponsor?.firstName} ${sponsor?.lastName}`}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 truncate">
                {sponsor?.companyName || `${sponsor?.firstName} ${sponsor?.lastName}`}
              </p>
              {sponsor?.verification?.isVerified && (
                <span className="text-xs text-green-600 flex items-center gap-1">
                  <FiCheck className="w-3 h-3" />
                  Verified
                </span>
              )}
            </div>
          </div>

          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{campaign.title}</h3>
          <p className="text-gray-500 text-sm mb-3 line-clamp-2 flex-1">{campaign.shortDescription || campaign.description?.slice(0, 100)}</p>

          <div className="flex flex-wrap gap-2 mb-4">
            {campaign.category && <Badge variant="outline" size="xs">{campaign.category}</Badge>}
            {campaign.requirements?.niches?.slice(0, 2).map(niche => (
              <Badge key={niche} variant="default" size="xs">{niche}</Badge>
            ))}
            {campaign.requirements?.niches?.length > 2 && (
              <Badge variant="default" size="xs">+{campaign.requirements.niches.length - 2} more</Badge>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <FiDollarSign className="w-4 h-4" />
                {formatCurrency(campaign.budget?.total)}
              </span>
              {daysRemaining !== null && (
                <span className="flex items-center gap-1">
                  <FiClock className="w-4 h-4" />
                  {daysRemaining}d left
                </span>
              )}
            </div>
            <FiExternalLink className="text-gray-400" />
          </div>
        </div>
      </Card>
    </Link>
  );
};

const DiscoverCampaignListItem = ({ campaign }) => {
  const sponsor = campaign.sponsor;
  const daysRemaining = campaign.daysRemaining;
  const isApplied = campaign.applications?.some(a => a.influencer?._id === user?._id);
  const isMatched = campaign.matches?.some(m => m.influencer?._id === user?._id);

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
                  {isMatched && <Badge variant="success" size="xs"><FiHeart className="w-3 h-3 mr-1" /> Matched</Badge>}
                  {isApplied && !isMatched && <Badge variant="warning" size="xs"><FiClock className="w-3 h-3 mr-1" /> Applied</Badge>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {campaign.category && <Badge variant="outline" size="xs">{campaign.category}</Badge>}
                {campaign.requirements?.niches?.slice(0, 3).map(niche => (
                  <Badge key={niche} variant="default" size="xs">{niche}</Badge>
                ))}
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <Avatar src={sponsor?.avatar} name={sponsor?.companyName} size="xs" />
                <span className="truncate">{sponsor?.companyName || `${sponsor?.firstName} ${sponsor?.lastName}`}</span>
                <span className="flex items-center gap-1 text-primary font-medium">
                  <FiDollarSign className="w-4 h-4" />
                  {formatCurrency(campaign.budget?.total)}
                </span>
                {daysRemaining !== null && (
                  <span className="flex items-center gap-1">
                    <FiClock className="w-4 h-4" />
                    {daysRemaining}d left
                  </span>
                )}
              </div>
            </div>
            <FiExternalLink className="text-gray-400 text-xl" />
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

export default DiscoverCampaigns;