import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { campaignAPI, userAPI } from '../services/api';
import { Card, Button, Badge, Avatar, Loading, Skeleton } from '../components';
import { formatCurrency, formatRelativeTime, formatCompactNumber, cn } from '../utils/helpers';
import {
  FiDollarSign, FiUsers, FiStar, FiTrendingUp, FiClock,
  FiPlus, FiArrowRight, FiExternalLink, FiHeart, FiGrid,
  FiSearch, FiActivity, FiAward
} from 'react-icons/fi';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentCampaigns, setRecentCampaigns] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        if (user?.role === 'sponsor') {
          const [statsRes, campaignsRes, matchesRes] = await Promise.all([
            campaignAPI.getStats(),
            campaignAPI.getMyCampaigns({ limit: 5 }),
            campaignAPI.getMyMatches({ limit: 5 }),
          ]);
          setStats(statsRes.data.stats);
          setRecentCampaigns(campaignsRes.data.campaigns);
          setMatches(matchesRes.data.matches);
        } else {
          const [campaignsRes, matchesRes] = await Promise.all([
            campaignAPI.discover({ limit: 5 }),
            campaignAPI.getMyMatches({ limit: 5 }),
          ]);
          setRecentCampaigns(campaignsRes.data.campaigns);
          setMatches(matchesRes.data.matches);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      </div>
    );
  }

  const sponsorStats = [
    { label: 'Total Campaigns', value: stats?.find(s => s._id === 'published')?.count || 0, icon: FiGrid, color: 'primary' },
    { label: 'Active Campaigns', value: stats?.find(s => s._id === 'active')?.count || 0, icon: FiActivity, color: 'success' },
    { label: 'Total Budget', value: formatCurrency(stats?.reduce((sum, s) => sum + (s.totalBudget || 0), 0) || 0), icon: FiDollarSign, color: 'warning' },
    { label: 'Total Matches', value: stats?.find(s => s._id === 'matched')?.count || stats?.reduce((sum, s) => sum + (s.totalMatches || 0), 0) || 0, icon: FiUsers, color: 'purple' },
  ];

  const influencerStats = [
    { label: 'Active Matches', value: matches.filter(m => ['matched', 'contracted', 'active'].includes(m.status)).length, icon: FiHeart, color: 'primary' },
    { label: 'Completed', value: matches.filter(m => m.status === 'completed').length, icon: FiAward, color: 'success' },
    { label: 'Total Earnings', value: formatCurrency(matches.reduce((sum, m) => sum + (m.contract?.compensation || 0), 0)), icon: FiDollarSign, color: 'warning' },
    { label: 'Avg Rating', value: user?.metrics?.averageRating?.toFixed(1) || 'N/A', icon: FiStar, color: 'purple' },
  ];

  const statCards = user?.role === 'sponsor' ? sponsorStats : influencerStats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-gray-500 mt-1">
            {user?.role === 'sponsor'
              ? "Here's an overview of your campaigns and matches."
              : "Here's your campaign activity and opportunities."}
          </p>
        </div>
        <div className="flex gap-3">
          {user?.role === 'sponsor' && (
            <Link to="/campaigns/create">
              <Button leftIcon={<FiPlus size={18} />}>Create Campaign</Button>
            </Link>
          )}
          <Link to="/campaigns/discover">
            <Button variant="secondary" leftIcon={<FiSearch size={18} />}>Discover Campaigns</Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index} hover className="border-l-4 border-primary">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={cn(
                'w-12 h-12 rounded-xl flex items-center justify-center',
                `bg-${stat.color}-100 text-${stat.color}-600`
              )}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Campaigns / Discovered Campaigns */}
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">
              {user?.role === 'sponsor' ? 'Your Recent Campaigns' : 'Recommended Campaigns'}
            </h2>
            <Link
              to={user?.role === 'sponsor' ? '/campaigns/my' : '/campaigns/discover'}
              className="text-sm text-primary hover:text-primary-dark flex items-center gap-1"
            >
              View all <FiArrowRight size={14} />
            </Link>
          </Card.Header>
          <Card.Body padding="none">
            {recentCampaigns.length === 0 ? (
              <div className="p-8 text-center">
                <FiGrid className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 mb-4">
                  {user?.role === 'sponsor' ? 'No campaigns yet' : 'No campaigns found'}
                </p>
                <Link to={user?.role === 'sponsor' ? '/campaigns/create' : '/campaigns/discover'}>
                  <Button size="sm" leftIcon={<FiPlus size={16} />}>
                    {user?.role === 'sponsor' ? 'Create Campaign' : 'Discover Campaigns'}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentCampaigns.map((campaign) => (
                  <Link
                    key={campaign._id}
                    to={`/campaigns/${campaign._id}`}
                    className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-14 h-14 rounded-xl bg-primary-bg flex items-center justify-center flex-shrink-0">
                      <FiGrid className="w-7 h-7 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{campaign.title}</h3>
                      <p className="text-sm text-gray-500 truncate">{campaign.shortDescription || campaign.description?.slice(0, 80)}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <StatusBadge status={campaign.status} size="sm" />
                        {campaign.budget && (
                          <span className="text-sm font-medium text-primary">
                            {formatCurrency(campaign.budget.total)}
                          </span>
                        )}
                      </div>
                    </div>
                    <FiExternalLink className="text-gray-400" />
                  </Link>
                ))}
              </div>
            )}
          </Card.Body>
        </Card>

        {/* Matches */}
        <Card>
          <Card.Header>
            <h2 className="text-lg font-semibold text-gray-900">Your Matches</h2>
            <Link to="/campaigns/my/matches" className="text-sm text-primary hover:text-primary-dark flex items-center gap-1">
              View all <FiArrowRight size={14} />
            </Link>
          </Card.Header>
          <Card.Body padding="none">
            {matches.length === 0 ? (
              <div className="p-8 text-center">
                <FiUsers className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 mb-4">No matches yet</p>
                <p className="text-sm text-gray-400">
                  {user?.role === 'sponsor'
                    ? 'Start a campaign to find influencers'
                    : 'Apply to campaigns to get matched'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {matches.map((match) => (
                  <Link
                    key={match._id || match.campaign?._id}
                    to={`/campaigns/${match.campaign?._id || match._id}`}
                    className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors"
                  >
                    <Avatar
                      src={match.influencer?.avatar || match.campaign?.sponsor?.avatar}
                      name={match.influencer
                        ? `${match.influencer.firstName} ${match.influencer.lastName}`
                        : match.campaign?.sponsor?.companyName}
                      size="lg"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {match.campaign?.title || match.title}
                      </h3>
                      <p className="text-sm text-gray-500 truncate">
                        {match.influencer
                          ? `${match.influencer.firstName} ${match.influencer.lastName}`
                          : match.campaign?.sponsor?.companyName}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <StatusBadge status={match.status} size="sm" />
                        {match.contract?.compensation && (
                          <span className="text-sm font-medium text-success">
                            {formatCurrency(match.contract.compensation)}
                          </span>
                        )}
                      </div>
                    </div>
                    <FiExternalLink className="text-gray-400" />
                  </Link>
                ))}
              </div>
            )}
          </Card.Body>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <Card.Header>
          <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
        </Card.Header>
        <Card.Body>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {user?.role === 'sponsor' ? (
              <>
                <Link to="/campaigns/create" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-primary-bg flex items-center justify-center text-primary">
                    <FiPlus size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Create Campaign</h3>
                  <p className="text-sm text-gray-500 mt-1">Launch a new campaign</p>
                </Link>
                <Link to="/campaigns/my" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                    <FiGrid size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">My Campaigns</h3>
                  <p className="text-sm text-gray-500 mt-1">Manage your campaigns</p>
                </Link>
                <Link to="/users/matches/suggested" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                    <FiUsers size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Find Influencers</h3>
                  <p className="text-sm text-gray-500 mt-1">Discover matching creators</p>
                </Link>
                <Link to="/messages" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-yellow-100 flex items-center justify-center text-yellow-600">
                    <FiMessageSquare size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Messages</h3>
                  <p className="text-sm text-gray-500 mt-1">Chat with collaborators</p>
                </Link>
              </>
            ) : (
              <>
                <Link to="/campaigns/discover" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-primary-bg flex items-center justify-center text-primary">
                    <FiSearch size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Discover Campaigns</h3>
                  <p className="text-sm text-gray-500 mt-1">Find new opportunities</p>
                </Link>
                <Link to="/campaigns/my/matches" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                    <FiHeart size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">My Matches</h3>
                  <p className="text-sm text-gray-500 mt-1">View active collaborations</p>
                </Link>
                <Link to="/profile/edit" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                    <FiUser size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Update Profile</h3>
                  <p className="text-sm text-gray-500 mt-1">Showcase your work</p>
                </Link>
                <Link to="/messages" className="p-4 rounded-xl border border-gray-200 hover:border-primary hover:bg-primary-bg transition-colors text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-yellow-100 flex items-center justify-center text-yellow-600">
                    <FiMessageSquare size={24} />
                  </div>
                  <h3 className="font-medium text-gray-900">Messages</h3>
                  <p className="text-sm text-gray-500 mt-1">Chat with sponsors</p>
                </Link>
              </>
            )}
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

const StatusBadge = ({ status, size = 'md', className = '' }) => {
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

  return (
    <Badge variant={config.variant} size={size} className={className}>
      {config.label}
    </Badge>
  );
};

export default Dashboard;