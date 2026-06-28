import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AppBreadcrumb, AppButton, AppCard, AppInput, AppSelect, AppTextarea,
} from '../../components/ui';
import { createComplaint } from '../../services/complaintService';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITY } from '../../utils/constants';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Leaflet default icon issues in Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIconRetina,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [17.7283, 83.3045]; // Center on MVP Colony, Visakhapatnam

function MapEventsHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function ChangeMapView({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] !== 0 && center[1] !== 0) {
      map.setView(center, 16);
    }
  }, [center, map]);
  return null;
}

export default function CreateComplaintPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  
  const [form, setForm] = useState({
    title: '',
    category: '',
    customCategory: '',
    description: '',
    area: '',
    landmark: '',
    street: '',
    wardNumber: '',
    pincode: '',
    latitude: '',
    longitude: '',
    priority: 'Medium',
  });

  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);

  // Clean up image preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must not exceed 5MB');
        return;
      }
      setImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleMapClick = (lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    setMapCenter([lat, lng]);
    handleReverseGeocode(lat, lng);
  };

  const handleReverseGeocode = async (lat, lng) => {
    setIsReverseGeocoding(true);
    const toastId = toast.loading('Retrieving address details...');
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=en`
      );
      if (response.ok) {
        const data = await response.json();
        const addr = data.address || {};
        
        // Find best match for Area/Locality
        const areaVal = addr.suburb || addr.neighbourhood || addr.village || addr.city_district || addr.suburb || addr.county || '';
        // Find best match for Street address
        const streetVal = addr.road || addr.street || addr.pedestrian || addr.footway || data.name || '';
        // Find pincode
        const pincodeVal = addr.postcode || '';

        setForm((prev) => ({
          ...prev,
          area: areaVal || prev.area,
          street: streetVal || prev.street,
          pincode: pincodeVal || prev.pincode,
        }));
        toast.success('Address details auto-filled!', { id: toastId });
      } else {
        toast.error('Failed to resolve address. Please enter details manually.', { id: toastId });
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error. Please type the address manually.', { id: toastId });
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      return toast.error('Geolocation is not supported by your browser');
    }

    const toastId = toast.loading('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        toast.dismiss(toastId);
        toast.success('Location pinned!');
        setForm((prev) => ({
          ...prev,
          latitude,
          longitude,
        }));
        setMapCenter([latitude, longitude]);
        handleReverseGeocode(latitude, longitude);
      },
      (err) => {
        toast.dismiss(toastId);
        toast.error('Could not get coordinates. Please select manually on the map.');
        console.error(err);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const validateStep = (s) => {
    if (s === 1) {
      if (!form.category) {
        toast.error('Please select a complaint category');
        return false;
      }
      if (form.category === 'Other' && !form.customCategory.trim()) {
        toast.error('Please specify custom category');
        return false;
      }
      if (!form.title.trim()) {
        toast.error('Please enter a complaint title');
        return false;
      }
      if (form.title.trim().length < 3) {
        toast.error('Title must be at least 3 characters');
        return false;
      }
      if (!form.description.trim()) {
        toast.error('Please describe the issue');
        return false;
      }
      if (form.description.trim().length < 10) {
        toast.error('Description must be at least 10 characters');
        return false;
      }
    } else if (s === 2) {
      if (!form.area.trim()) {
        toast.error('Area/Locality is required');
        return false;
      }
      if (!form.landmark.trim()) {
        toast.error('Landmark is required');
        return false;
      }
      if (!form.street.trim()) {
        toast.error('Street/Address is required');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => setStep((prev) => prev - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateStep(1) || !validateStep(2)) return;

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val !== '' && val != null) fd.append(key, val);
      });
      if (image) fd.append('beforeImage', image);

      await createComplaint(fd);
      toast.success('Complaint filed successfully!');
      navigate('/dashboard/complaints');
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast.error(
        errors?.length
          ? errors.join(', ')
          : err.response?.data?.message || 'Submission failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Compile selected location string for UI display
  const getSelectedLocationString = () => {
    const parts = [];
    if (form.area) parts.push(form.area);
    if (form.landmark) parts.push(`Near ${form.landmark}`);
    if (form.street) parts.push(form.street);
    return parts.join(', ') || 'No location pinned yet';
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AppBreadcrumb items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'File Complaint' },
      ]} />

      <div>
        <h1 className="page-header">Submit a Civic Complaint</h1>
        <p className="page-subtitle">Provide details of the issue to register it with the administration</p>
      </div>

      {/* 3-Step Wizard Navigation Indicator */}
      <div className="flex items-center justify-between rounded-2xl border bg-slate-50 p-4 dark:bg-slate-900/50">
        {[
          { num: 1, label: 'Issue Details' },
          { num: 2, label: 'Location & Map' },
          { num: 3, label: 'Media & Submit' },
        ].map((item, idx) => (
          <div key={item.num} className="flex flex-1 items-center">
            <div className="flex items-center gap-2.5">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                step === item.num
                  ? 'gradient-primary text-white shadow shadow-primary-500/20 scale-110'
                  : step > item.num
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-[var(--color-text-muted)]'
              }`}>
                {step > item.num ? '✓' : item.num}
              </div>
              <span className={`text-xs font-bold md:text-sm ${
                step === item.num ? 'text-primary-500' : 'text-[var(--color-text-muted)]'
              }`}>
                {item.label}
              </span>
            </div>
            {idx < 2 && (
              <div className={`mx-4 h-0.5 flex-1 transition-all duration-500 ${
                step > item.num + 0.5 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
              }`} />
            )}
          </div>
        ))}
      </div>

      <AppCard>
        <form onSubmit={handleSubmit} className="space-y-6">
          <AnimatePresence mode="wait">
            {/* STEP 1: Issue Details */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="border-b pb-3 mb-4">
                  <h2 className="text-lg font-bold text-[var(--color-text)]">1. Complaint Categories & Details</h2>
                  <p className="text-xs text-[var(--color-text-muted)]">Select appropriate classification and describe the civic issue</p>
                </div>

                <AppSelect
                  label="Category *"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="Select complaint category"
                  options={COMPLAINT_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  required
                />

                {form.category === 'Other' && (
                  <AppInput
                    label="Custom Category *"
                    name="customCategory"
                    value={form.customCategory}
                    onChange={handleChange}
                    placeholder="Describe the complaint category"
                    required
                  />
                )}

                <AppInput
                  label="Complaint Title *"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Large pothole causing accidents"
                  required
                />

                <AppTextarea
                  label="Detailed Description *"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the issue in detail (minimum 10 characters)"
                  rows={5}
                  required
                />

                <div className="flex justify-end pt-3">
                  <AppButton type="button" onClick={handleNext}>
                    Continue to Location
                  </AppButton>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Location Information */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="border-b pb-3 mb-4">
                  <h2 className="text-lg font-bold text-[var(--color-text)]">2. Geographic & Address Details</h2>
                  <p className="text-xs text-[var(--color-text-muted)]">Pin the exact location on the map and confirm address attributes</p>
                </div>

                {/* Map Picker and Current Location Button */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="block text-sm font-semibold text-[var(--color-text)]">
                      Identify Location on Map *
                    </label>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary-500 px-3 py-1.5 text-xs font-bold text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/20 transition-all cursor-pointer"
                    >
                      📍 Use My Current Location
                    </button>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border shadow-sm" style={{ zIndex: 1 }}>
                    <MapContainer
                      center={mapCenter}
                      zoom={14}
                      scrollWheelZoom={true}
                      style={{ height: '320px', width: '100%' }}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {form.latitude && form.longitude && (
                        <Marker position={[form.latitude, form.longitude]} />
                      )}
                      <MapEventsHandler onMapClick={handleMapClick} />
                      <ChangeMapView center={mapCenter} />
                    </MapContainer>
                  </div>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    * Tap or click directly on the map to drop a pin on the issue coordinates.
                  </p>
                </div>

                {/* Highlight Selected Address Display */}
                <div className="rounded-xl border border-primary-100 bg-primary-50/25 p-4 dark:border-primary-950/20 dark:bg-primary-950/10">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary-600">Selected Location</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--color-text)]">
                    {getSelectedLocationString()}
                  </p>
                  {form.latitude && (
                    <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                      Coordinates captured silently: {Number(form.latitude).toFixed(5)}, {Number(form.longitude).toFixed(5)}
                    </p>
                  )}
                </div>

                {/* Address Form Inputs */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <AppInput
                    label="Area / Locality *"
                    name="area"
                    value={form.area}
                    onChange={handleChange}
                    placeholder="e.g. MVP Colony"
                    required
                  />
                  <AppInput
                    label="Landmark *"
                    name="landmark"
                    value={form.landmark}
                    onChange={handleChange}
                    placeholder="e.g. Near Community Hall"
                    required
                  />
                </div>

                <AppInput
                  label="Street / Address *"
                  name="street"
                  value={form.street}
                  onChange={handleChange}
                  placeholder="e.g. Sector 5 Main Road"
                  required
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <AppInput
                    label="Ward Number (optional)"
                    name="wardNumber"
                    value={form.wardNumber}
                    onChange={handleChange}
                    placeholder="e.g. Ward 42"
                  />
                  <AppInput
                    label="Pincode (optional)"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="e.g. 530017"
                  />
                </div>

                <div className="flex justify-between pt-3">
                  <AppButton type="button" variant="secondary" onClick={handleBack}>
                    Back
                  </AppButton>
                  <AppButton type="button" onClick={handleNext} disabled={isReverseGeocoding}>
                    Continue to Priority
                  </AppButton>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Media & Priority */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="border-b pb-3 mb-4">
                  <h2 className="text-lg font-bold text-[var(--color-text)]">3. Priority & Supporting Media</h2>
                  <p className="text-xs text-[var(--color-text-muted)]">Attach an image of the issue and choose priority importance</p>
                </div>

                <AppSelect
                  label="Complaint Priority"
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                  options={COMPLAINT_PRIORITY.map((p) => ({ value: p, label: p }))}
                />

                <div className="space-y-2.5">
                  <label className="block text-sm font-semibold text-[var(--color-text)]">
                    Upload Complaint Image (optional)
                  </label>
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-all">
                    <input
                      type="file"
                      id="beforeImage"
                      accept="image/jpeg,image/png,image/jpg,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <label htmlFor="beforeImage" className="flex flex-col items-center justify-center cursor-pointer space-y-2">
                      <span className="text-3xl">📷</span>
                      <span className="text-sm font-bold text-primary-600">Click to upload image</span>
                      <span className="text-xs text-[var(--color-text-muted)]">Supporting formats: JPG, JPEG, PNG, WEBP (Max 5MB)</span>
                    </label>

                    {previewUrl && (
                      <div className="relative mt-5 w-full max-w-xs overflow-hidden rounded-xl border-2 border-primary-100 shadow-md">
                        <img src={previewUrl} alt="Preview" className="h-44 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setImage(null);
                            setPreviewUrl('');
                          }}
                          className="absolute top-2.5 right-2.5 rounded-full bg-red-600 p-1.5 text-white hover:bg-red-700 shadow cursor-pointer transition-all"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-between pt-3">
                  <AppButton type="button" variant="secondary" onClick={handleBack}>
                    Back
                  </AppButton>
                  <AppButton type="submit" loading={loading} className="flex-1 ml-3">
                    Submit Complaint
                  </AppButton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </AppCard>
    </div>
  );
}
