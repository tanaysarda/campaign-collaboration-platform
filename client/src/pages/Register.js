import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import { Input, Button } from '../components';
import { FiMail, FiLock, FiUser, FiBriefcase, FiEye, FiEyeOff, FiCheck, FiAlertCircle } from 'react-icons/fi';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('influencer');
  const [error, setError] = useState('');

  const { values, errors, handleChange, handleBlur, handleSubmit, setFieldError } = useForm({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      username: '',
      agreeTerms: false,
    },
    validate: (values) => {
      const errs = {};
      if (!values.firstName) errs.firstName = 'First name is required';
      if (!values.lastName) errs.lastName = 'Last name is required';
      if (!values.email) {
        errs.email = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
        errs.email = 'Please enter a valid email';
      }
      if (!values.password) {
        errs.password = 'Password is required';
      } else if (values.password.length < 8) {
        errs.password = 'Password must be at least 8 characters';
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(values.password)) {
        errs.password = 'Password must contain uppercase, lowercase, number, and special character';
      }
      if (values.password !== values.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match';
      }
      if (!values.username) {
        errs.username = 'Username is required';
      } else if (values.username.length < 3) {
        errs.username = 'Username must be at least 3 characters';
      } else if (!/^[a-zA-Z0-9_]+$/.test(values.username)) {
        errs.username = 'Username can only contain letters, numbers, and underscores';
      }
      if (!values.agreeTerms) {
        errs.agreeTerms = 'You must agree to the terms and conditions';
      }
      return errs;
    },
    onSubmit: async (values) => {
      setError('');
      const { confirmPassword, agreeTerms, ...userData } = values;
      const result = await register({ ...userData, role });
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error);
      }
    },
  });

  const passwordStrength = React.useMemo(() => {
    const pwd = values.password || '';
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[a-z]/.test(pwd)) strength++;
    if (/\d/.test(pwd)) strength++;
    if (/[@$!%*?&]/.test(pwd)) strength++;
    return strength;
  }, [values.password]);

  const roleOptions = [
    { value: 'influencer', label: 'Influencer', desc: 'Create content, grow audience', icon: FiUser },
    { value: 'sponsor', label: 'Sponsor', desc: 'Run campaigns, find creators', icon: FiBriefcase },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <span className="text-white text-2xl">🤝</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">CampaignHub</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Create your account</h1>
          <p className="mt-2 text-gray-600">Join thousands of creators and brands</p>
        </div>

        {/* Role selector */}
        <div className="mb-6">
          <label className="label">I want to</label>
          <div className="grid grid-cols-2 gap-3">
            {roleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                className={`
                  relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-left
                  ${role === option.value
                    ? 'border-primary bg-primary-bg text-primary'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }
                `}
              >
                <option.icon className="w-6 h-6" aria-hidden="true" />
                <span className="font-medium">{option.label}</span>
                <span className="text-xs opacity-75">{option.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2" role="alert">
              <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="First Name"
              name="firstName"
              value={values.firstName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.firstName}
              placeholder="John"
              autoComplete="given-name"
              leftIcon={<FiUser className="w-5 h-5" />}
              required
            />
            <Input
              label="Last Name"
              name="lastName"
              value={values.lastName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.lastName}
              placeholder="Doe"
              autoComplete="family-name"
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
            autoComplete="username"
            leftIcon={<FiUser className="w-5 h-5" />}
            required
            helperText="Letters, numbers, and underscores only"
          />

          <Input
            label="Email"
            type="email"
            name="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            placeholder="you@example.com"
            autoComplete="email"
            leftIcon={<FiMail className="w-5 h-5" />}
            required
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.password}
              placeholder="••••••••"
              autoComplete="new-password"
              leftIcon={<FiLock className="w-5 h-5" />}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
            </button>
          </div>

          {/* Password strength indicator */}
          {values.password && (
            <div className="space-y-1">
              <div className="flex gap-1" role="progressbar" aria-valuenow={passwordStrength} aria-valuemin={0} aria-valuemax={5}>
                {Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i < passwordStrength
                        ? passwordStrength <= 2 ? 'bg-red-500' : passwordStrength <= 3 ? 'bg-yellow-500' : 'bg-green-500'
                        : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500">
                {['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][passwordStrength] || 'Very weak'}
              </p>
            </div>
          )}

          <Input
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            value={values.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.confirmPassword}
            placeholder="••••••••"
            autoComplete="new-password"
            leftIcon={<FiLock className="w-5 h-5" />}
            required
          />

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="agreeTerms"
              name="agreeTerms"
              checked={values.agreeTerms}
              onChange={(e) => handleChange({ target: { name: 'agreeTerms', checked: e.target.checked } })}
              className="w-4 h-4 mt-0.5 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <label htmlFor="agreeTerms" className="text-sm text-gray-600">
              I agree to the{' '}
              <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>{' '}
              and{' '}
              <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
            </label>
          </div>

          <Button type="submit" fullWidth size="lg" className="mt-2">
            Create account
          </Button>
        </form>

        {/* Sign in link */}
        <p className="mt-6 text-center text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:text-primary-dark">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;