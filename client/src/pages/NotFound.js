import React from 'react';
import { Link } from 'react-router-dom';
import { FiHome, FiSearch, FiArrowLeft } from 'react-icons/fi';

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="mb-8">
          <span className="text-9xl font-bold text-gray-200">404</span>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Page Not Found</h1>
        <p className="text-gray-500 mb-8 max-w-md mx-auto">
          Sorry, we couldn't find the page you're looking for. It might have been moved or doesn't exist.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/dashboard">
            <button className="btn btn-primary">
              <FiHome size={18} /> Go to Dashboard
            </button>
          </Link>
          <Link to="/campaigns">
            <button className="btn btn-secondary">
              <FiSearch size={18} /> Browse Campaigns
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;