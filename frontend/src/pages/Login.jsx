import SocialLogin from "../components/SocialLogin";
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, MessageCircle, Loader2 } from 'lucide-react';
import { LoginUser } from '../api/axios';
import socket from '../socket/index.js';

const Login = ({ signup = false }) => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      navigate('/chat', { replace: true });
    }
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await LoginUser(formData);
      socket.auth = { token: localStorage.getItem('accessToken') };
      socket.connect();
      navigate('/chat');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen grid lg:grid-cols-[1fr_0.9fr]">


      <div className="flex items-center justify-center px-5 py-10 sm:p-10">
        <div className="w-full max-w-md">

          {/* Logo */}
          <div className="mb-7">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-[#132e30] rounded-2xl shadow-sm mb-5">
              <MessageCircle className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-[#132e30]">{signup ? "Create your account" : "Welcome back"}</h1>
            <p className="text-[#3d3636] opacity-70 mt-2">{signup ? "Continue with Google to join Connect Chat." : "Sign in to Connect Chat."}</p>
          </div>

          <p className="mb-5 text-center text-sm text-gray-700">
            Need help? <a className="underline" href="mailto:completeworks99@gmail.com">completeworks99@gmail.com</a>
          </p>

          <div className="bg-white rounded-3xl shadow-sm p-5 sm:p-8 border border-[#dce8e3]">
            <SocialLogin signup={signup} />
            {!signup && <form onSubmit={handleSubmit} className="space-y-6">

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#3d3636] mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#66342b]" />
                  <input
                    type="email"
                    id="email" name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg 
                    focus:ring-2 focus:ring-[#FE795F] focus:border-transparent outline-none"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-[#3d3636] mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#66342b]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password" name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg 
                    focus:ring-2 focus:ring-[#FE795F] outline-none"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#66342b] hover:text-[#3d3636]"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#176b61] text-white py-3 rounded-lg
                font-medium hover:bg-[#12564e] transition shadow-lg
                disabled:opacity-50 flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>}

            <div className="mt-6 text-center text-sm text-[#3d3636]">
              {signup ? "Already have an account?" : "New to Connect Chat?"}{' '}
              <Link to={signup ? "/login" : "/signup"} className="text-[#176b61] font-semibold">
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </div>
          </div>

        </div>
      </div>

      <aside className="auth-art hidden lg:flex items-center justify-center p-12" aria-hidden="true">
        <div className="auth-preview max-w-sm w-full">
          <div className="flex items-center gap-3 border-b border-white/15 pb-5 mb-6">
            <MessageCircle size={22} />
            <span className="font-semibold tracking-tight">Connect Chat</span>
          </div>
          <div className="rounded-2xl rounded-bl-sm bg-white/12 px-5 py-4 mr-10">Are we still on for tonight?</div>
          <div className="rounded-2xl rounded-br-sm bg-[#a8e6ce] text-[#132e30] px-5 py-4 ml-10 mt-4">Yes! See you at 7.</div>
        </div>
      </aside>
    </div>
  );
};

export default Login;
