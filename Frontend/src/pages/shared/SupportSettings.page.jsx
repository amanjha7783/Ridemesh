import { useContext, useState } from 'react';
import { ArrowLeft, HelpCircle, KeyRound, MapPin, Radio, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PassengerLayout } from '../../components/layout/PassengerLayout.jsx';
import { CaptainLayout } from '../../components/layout/CaptainLayout.jsx';
import {
  AwaitingBackendBanner,
  Button,
  Card,
  Input,
  PasswordInput,
  useToast,
} from '../../components/common/index.js';
import { CaptainDataContext, UserDataContext } from '../../context/UserDataContext.jsx';
import { SocketContext } from '../../context/SocketDataContext.js';
import { useDeviceLocation } from '../../components/useDeviceLocation.jsx';
import {
  CAPTAIN_TOKEN_KEY,
  USER_TOKEN_KEY,
  authService,
  getApiErrorMessage,
} from '../../services/api.js';

export const SupportSettingsPage = ({ role = 'user', mode = 'support' }) => {
  const { user, setuser } = useContext(UserDataContext);
  const { captain, setCaptain } = useContext(CaptainDataContext);
  const { isConnected } = useContext(SocketContext);
  const { permissionState } = useDeviceLocation({ enabled: false });
  const toast = useToast();

  const Layout = role === 'captain' ? CaptainLayout : PassengerLayout;
  const backTo = role === 'captain' ? '/captain-profile' : '/user-profile';
  const account = role === 'captain' ? captain : user;

  const [profileError, setProfileError] = useState('');
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    if (profileSubmitting) return;
    const fields = new FormData(event.currentTarget);
    const updateProfile = role === 'captain' ? authService.updateCaptainProfile : authService.updateUserProfile;
    const setAccount = role === 'captain' ? setCaptain : setuser;

    setProfileError('');
    setProfileSubmitting(true);
    try {
      const { data } = await updateProfile({
        fullname: {
          firstname: fields.get('firstname').trim(),
          lastname: fields.get('lastname').trim(),
        },
      });
      setAccount((current) => current?._id === account?._id
        ? { ...current, fullname: data.fullname }
        : current);
      toast.success('Profile updated.');
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Could not update your profile.'));
    } finally {
      setProfileSubmitting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!currentPassword || newPassword.length < 6) {
      setPwError('Enter your current password and a new password (min 6 characters).');
      return;
    }
    if (newPassword === currentPassword) {
      setPwError('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Password confirmation does not match.');
      return;
    }
    setPwSubmitting(true);
    try {
      const res =
        role === 'captain'
          ? await authService.changeCaptainPassword({
              currentPassword,
              newPassword,
              confirmPassword,
            })
          : await authService.changeUserPassword({
              currentPassword,
              newPassword,
              confirmPassword,
            });
      if (res.data?.token) {
        localStorage.setItem(role === 'captain' ? CAPTAIN_TOKEN_KEY : USER_TOKEN_KEY, res.data.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(res.data?.message || 'Password updated successfully.');
    } catch (err) {
      setPwError(getApiErrorMessage(err, 'Could not change password.'));
    } finally {
      setPwSubmitting(false);
    }
  };

  const titles = {
    'edit-profile': {
      title: 'Edit Profile',
      subtitle: 'Update your RideMesh account information.',
    },
    settings: {
      title: 'App Settings',
      subtitle: 'Diagnostics, location access, and local data.',
    },
    support: {
      title: 'Help & Support',
      subtitle: 'Answers to common trip and safety questions.',
    },
  };

  const meta = titles[mode] || titles.support;

  return (
    <Layout title={meta.title} subtitle={meta.subtitle}>
      <div className="space-y-4">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#17243A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>

        {mode === 'edit-profile' && (
          <Card padding="p-5">
            <form key={account?._id} className="space-y-3" onSubmit={handleUpdateProfile}>
              {profileError && <p role="alert" className="text-sm text-[#DC4545]">{profileError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="First name"
                  name="firstname"
                  autoComplete="given-name"
                  required
                  minLength={3}
                  maxLength={120}
                  defaultValue={account?.fullname?.firstname || ''}
                  readOnly={profileSubmitting}
                />
                <Input
                  label="Last name (optional)"
                  name="lastname"
                  autoComplete="family-name"
                  minLength={3}
                  maxLength={120}
                  defaultValue={account?.fullname?.lastname || ''}
                  readOnly={profileSubmitting}
                />
              </div>
              <Input
                label="Email"
                type="email"
                value={account?.email || ''}
                readOnly
              />
              <Button type="submit" fullWidth loading={profileSubmitting}>
                Save Changes
              </Button>
            </form>
          </Card>
        )}

        {mode === 'settings' && (
          <div className="space-y-4">
            <Card padding="p-4" className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-[#F5F6F8] p-3.5">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-[#17243A]" />
                  <div>
                    <p className="text-sm font-bold text-[#17243A]">GPS Permission</p>
                    <p className="text-xs text-[#687386] capitalize">{permissionState}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#F5F6F8] p-3.5">
                <div className="flex items-center gap-2.5">
                  <Radio className="h-4 w-4 text-[#17243A]" />
                  <div>
                    <p className="text-sm font-bold text-[#17243A]">Real-time Socket</p>
                    <p className="text-xs text-[#687386]">
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </p>
                  </div>
                </div>
              </div>

              {role === 'user' && (
                <Button
                  variant="outline"
                  fullWidth
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => {
                    localStorage.removeItem('ridemesh_recent_locations');
                    toast.success('Cleared local recent locations.');
                  }}
                >
                  Clear Recent Search Locations
                </Button>
              )}

              <Link
                to="/legal"
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#E2E6ED] px-3.5 py-2.5 text-sm font-bold text-[#17243A] hover:bg-[#F5F6F8]"
              >
                <span>Terms &amp; Privacy Notice</span>
                <span className="text-xs font-semibold text-[#687386]">View</span>
              </Link>
            </Card>

            <Card padding="p-4">
              <form onSubmit={handleChangePassword} noValidate className="space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#17243A]" />
                  <h2 className="text-sm font-extrabold text-[#17243A]">Change Password</h2>
                </div>
                {pwError && (
                  <p role="alert" className="text-xs font-medium text-[#DC4545]">
                    {pwError}
                  </p>
                )}
                <PasswordInput
                  label="Current password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (pwError) setPwError('');
                  }}
                />
                <PasswordInput
                  label="New password"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (pwError) setPwError('');
                  }}
                />
                <PasswordInput
                  label="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (pwError) setPwError('');
                  }}
                />
                <Button type="submit" fullWidth loading={pwSubmitting}>
                  Update Password
                </Button>
              </form>
            </Card>
          </div>
        )}

        {mode === 'support' && (
          <>
            <AwaitingBackendBanner
              feature="Support Ticket Submission"
              endpointHint="POST /api/support/tickets"
            />
            <Card padding="p-4" className="space-y-3">
              {[
                {
                  q: 'How is my trip fare calculated?',
                  a: 'Fares are calculated server-side using base fare plus Geoapify driving distance and estimated travel time.',
                },
                {
                  q: 'How does OTP verification work?',
                  a: 'Once a Captain accepts your ride, share the 4-digit OTP shown on your screen so the Captain can start the trip.',
                },
                {
                  q: 'How do ride cancellations work?',
                  a: 'Passengers can cancel pending or accepted rides before start, and Captains can reject offers or cancel prior to trip start from the ride screen.',
                },
              ].map((faq) => (
                <div key={faq.q} className="rounded-xl bg-[#F5F6F8] p-3.5">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#17243A]">
                    <HelpCircle className="h-4 w-4 text-[#FFC928] shrink-0" />
                    {faq.q}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#687386]">{faq.a}</p>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
};
