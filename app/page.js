'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';

// Leaflet components dynamically imported to prevent SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const Circle = dynamic(() => import('react-leaflet').then(mod => mod.Circle), { ssr: false });
const LocationMarker = dynamic(() => import('./LocationMarker'), { ssr: false });

// Geoapify API Key
const GEOAPIFY_KEY = '06cde047658340489ecb43caa8266be1';

export default function Home() {
  const [userPin, setUserPin] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [L, setL] = useState(null);
  const [year, setYear] = useState(2026);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [formStatus, setFormStatus] = useState(null); // null, 'loading', 'success', 'error'
  const [formError, setFormError] = useState('');
  const mapRef = useRef(null);

  const officeLat = 7.4419;
  const officeLng = 125.8133;
  const radiusKm = 50;

  // Set year on mount to fix hydration mismatch
  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  // 
  // Fix Leaflet default icons
  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('leaflet').then((module) => {
        const LeafletLib = module.default;
        setL(LeafletLib);
        delete LeafletLib.Icon.Default.prototype._getIconUrl;
        LeafletLib.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
      });
    }
  }, []);

  // Geoapify autocomplete
  useEffect(() => {
    if (searchQuery.length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
          searchQuery
        )}&limit=5&apiKey=${GEOAPIFY_KEY}`;
        
        const res = await fetch(url);
        
        if (!res.ok) {
          console.error('API Error:', res.status, res.statusText);
          setSuggestions([]);
          return;
        }
        
        const data = await res.json();
        
        if (data.features && data.features.length > 0) {
          setSuggestions(data.features);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error('Geoapify error:', err);
        setSuggestions([]);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const updateLocation = (latlng) => {
    setUserPin(latlng);
    setSuggestions([]);
    setSearchQuery('');
    if (mapRef.current?.setView) {
      mapRef.current.setView([latlng.lat, latlng.lng], 10);
    }
  };

  const distance = userPin && L 
    ? Math.round(L.latLng(userPin.lat, userPin.lng).distanceTo(L.latLng(officeLat, officeLng)) / 1000) 
    : null;
  const message =
    distance === null
      ? 'Search or click the map to check your location'
      : distance <= radiusKm
      ? `Great! We serve your area (${distance} km away)`
      : `We're a bit far (${distance} km) — contact us to discuss!`;

  // Clickable map component is now imported as LocationMarker

  const handleScroll = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handle contact form submission
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');
    setFormError('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setFormStatus('success');
        setFormData({ name: '', email: '', message: '' });
        // Reset success message after 5 seconds
        setTimeout(() => setFormStatus(null), 5000);
      } else {
        setFormStatus('error');
        setFormError(data.error || 'Failed to send message');
      }
    } catch (error) {
      setFormStatus('error');
      setFormError('Network error. Please try again.');
      console.error('Contact form error:', error);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Portfolio items with customizable Facebook links
  const portfolioItems = [
    { id: 1, image: '/images/por (1).jpg', facebookLink: 'https://www.facebook.com/share/p/14cFFFdPhw1/' },
    { id: 2, image: '/images/por (2).jpg', facebookLink: 'https://www.facebook.com/share/p/1Kau7WCozb/' },
    { id: 3, image: '/images/por (3).jpg', facebookLink: 'https://www.facebook.com/share/p/17qxobFrTk/' },
    { id: 4, image: '/images/por (4).jpg', facebookLink: 'https://www.facebook.com/share/p/1HfMLBdV64/' },
    { id: 5, image: '/images/por (5).jpg', facebookLink: 'https://www.facebook.com/share/p/1FHVsfWjF5/' },
    { id: 6, image: '/images/por (6).jpg', facebookLink: 'https://www.facebook.com/share/p/14Ymwo7We3R/' },
  ];

  // Create colored marker icon
  const createColoredIcon = (color) => {
    if (!L) return null;
    const hue = color === 'blue' ? 200 : color === 'green' ? 120 : 0;
    return L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      className: `hue-rotate-${hue} saturate-300`,
    });
  };

  return (
    <div className="min-h-screen bg-[#D1E5B5] text-[#425a1C] font-sans scroll-smooth">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-[#96C53B]/95 backdrop-blur-md z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between py-2 sm:py-4 gap-2 sm:gap-0">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <Image
                src="/images/logo.jpg"
                alt="DM Architect Logo"
                width={40}
                height={40}
                className="object-contain rounded-full w-10 sm:w-12"
                priority
              />
              <h1 className="text-base sm:text-xl md:text-2xl font-bold text-center sm:text-left leading-tight">
                DM Architect Design+ Interiors
              </h1>
            </div>

            <ul className="flex flex-wrap justify-center sm:justify-end gap-3 sm:gap-4 md:gap-6 text-sm sm:text-base font-medium">
              {['About', 'Portfolio', 'Services', 'Clients', 'Contact', 'Service Area'].map((item) => (
                <li key={item}>
                  <button
                    onClick={() => handleScroll(item.toLowerCase().replace(' ', '-'))}
                    className="hover:text-white transition min-h-[40px] px-3 py-1.5 flex items-center justify-center active:scale-95"
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>

      <main className="pt-28 sm:pt-32">
        {/* About Section */}
        <section id="about" className="py-16 px-4 sm:px-6 bg-gradient-to-b from-[#D1E5B5] to-white">
          <div className="max-w-6xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6 md:mb-10">About Us</h2>
            <p className="text-base sm:text-lg md:text-xl max-w-3xl mx-auto mb-10 leading-relaxed">
              DM Architect Design+ Interiors is a passionate Philippine-based studio specializing in
              innovative architecture and luxurious interior spaces. We blend modern design with
              functionality to create environments that inspire and endure.
            </p>
            <div className="aspect-video max-w-5xl mx-auto rounded-xl overflow-hidden shadow-2xl border-4 border-[#96C53B]">
              <video
                src="/images/arvid.mp4"
                autoPlay
                muted
                loop
                playsInline
                controls
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Service Area Map */}
        <section id="service-area" className="py-16 px-4 sm:px-6 bg-[#D1E5B5]">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-center mb-8 text-[#425a1C]">
              Check Our Service Area
            </h2>

            <p className="text-base sm:text-lg text-center mb-6">
              Type your address or click the map to see if we serve your location (within ~50 km of
              our office in Tagum City, Apokon).
            </p>

            {/* Search bar */}
            <div className="mb-6 relative max-w-2xl mx-auto">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter your address (e.g., Tagum City, Manila)..."
                className="w-full p-4 rounded-xl border-2 border-[#96C53B] focus:outline-none focus:ring-2 focus:ring-[#425a1C] text-base sm:text-lg"
              />
              {searchQuery.length > 0 && searchQuery.length < 3 && (
                <div className="mt-2 text-sm text-orange-600 px-2">
                  Type at least 3 characters to see suggestions...
                </div>
              )}
              {suggestions.length > 0 && (
                <div className="mt-3 p-4 bg-white rounded-xl shadow-md border border-[#96C53B] max-h-64 overflow-y-auto">
                  <h3 className="text-base sm:text-lg font-semibold mb-3 text-[#425a1C]">Suggestions</h3>
                  <ul className="space-y-2">
                    {suggestions.map((feature, i) => (
                      <li
                        key={i}
                        className="p-3 bg-gray-50 rounded-lg hover:bg-[#D1E5B5] cursor-pointer transition text-sm sm:text-base"
                        onClick={() =>
                          updateLocation({ lat: feature.properties.lat, lng: feature.properties.lon })
                        }
                      >
                        {feature.properties.formatted}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Selected location info */}
            {userPin && (
              <div className="mb-6 p-5 bg-white rounded-xl shadow-md border border-[#96C53B] max-w-2xl mx-auto text-sm sm:text-base">
                <h3 className="font-bold mb-2 text-[#425a1C]">Selected Location</h3>
                <p>
                  Coordinates: {userPin.lat.toFixed(6)}, {userPin.lng.toFixed(6)}
                </p>
                <p className="my-1">Distance: {distance !== null ? `${distance} km` : '—'}</p>
                <p className={`${distance !== null && distance <= radiusKm ? 'text-green-600' : 'text-red-600'} font-medium`}>
                  {message}
                </p>
              </div>
            )}

            {/* Leaflet Map */}
            <div className="relative h-[350px] sm:h-[450px] md:h-[500px] rounded-2xl overflow-hidden shadow-2xl border-4 border-[#96C53B] z-10">
              <MapContainer key="service-map" center={[officeLat, officeLng]} zoom={10} style={{ height: '100%', width: '100%', position: 'relative' }} ref={mapRef}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
                <Marker position={[officeLat, officeLng]} icon={createColoredIcon('blue')}>
                  <Popup>DM Architect Main Office<br />Tagum City, Apokon</Popup>
                </Marker>
                {userPin && (
                  <Marker position={[userPin.lat, userPin.lng]} icon={createColoredIcon(distance !== null && distance > radiusKm ? 'red' : 'green')}>
                    <Popup>Your location - {distance} km away</Popup>
                  </Marker>
                )}
                <Circle center={[officeLat, officeLng]} radius={radiusKm * 1000} pathOptions={{ color: '#96C53B', fillColor: '#96C53B', fillOpacity: 0.15, weight: 3 }} />
                <LocationMarker onPin={updateLocation} />
              </MapContainer>
            </div>

            <p className="mt-8 text-xl font-medium text-center text-[#425a1C]">{message}</p>
          </div>
        </section>

        {/* Portfolio Section */}
        <section id="portfolio" className="py-16 px-4 sm:px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-center mb-12">Portfolio</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-10">
              {portfolioItems.map((item) => (
                <div key={item.id} className="group relative aspect-square rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-shadow duration-300">
                  <Image
                    src={item.image}
                    alt={`Project ${item.id}`}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <a
                      href={item.facebookLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#96C53B] text-white px-6 py-3 rounded-full font-semibold hover:bg-[#425a1C] transition text-sm sm:text-base"
                    >
                      View on Facebook
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="py-16 px-4 sm:px-6 bg-[#D1E5B5]">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 sm:gap-12">
            {[
              { title: 'Design', src: '/images/des.jpg', description: 'We create thoughtful, client-focused architectural and interior designs that balance aesthetics, functionality, and sustainability.' },
              { title: 'Construction', src: '/images/con.jpg', description: 'From concept to completion, our expert team ensures high-quality construction with attention to detail and timely delivery.' }
            ].map((s,i)=>(
              <div key={i} className="text-center">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4 sm:mb-6 text-[#425a1C]">{s.title}</h2>
                <Image src={s.src} alt={s.title} width={600} height={400} className="rounded-xl shadow-lg mx-auto mb-4 sm:mb-6 object-cover"/>
                <p className="text-base sm:text-lg leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Clients Section */}
        <section id="clients" className="py-16 px-4 sm:px-6 bg-white">
          <div className="max-w-7xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-12 text-[#425a1C]">Our Clients</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[
                { src: '/images/mbsi.jpg', link: 'https://www.facebook.com/profile.php?id=61568426387277' },
                { src: '/images/sp.jpg', link: 'https://www.facebook.com/skinperfectionmainpage' },
                { src: '/images/yas.jpg', link: 'https://www.facebook.com/yasumiheadspa' }
              ].map((c,i)=>(
                <div key={i} className="group relative aspect-square rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-shadow duration-300 mx-auto max-w-xs w-full">
                  <Image src={c.src} alt={`Client ${i+1}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-300"/>
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <a href={c.link} target="_blank" rel="noopener noreferrer" className="bg-[#96C53B] text-white px-5 py-3 rounded-full font-semibold hover:bg-[#425a1C] transition text-sm sm:text-base">
                      View on Facebook
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="py-16 px-4 sm:px-6 bg-[#96C53B] text-white">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-8">Get in Touch</h2>
            
            {formStatus === 'success' && (
              <div className="mb-6 p-4 bg-green-600 rounded-lg text-white">
                ✓ Thank you for your message! We'll get back to you soon.
              </div>
            )}
            
            {formStatus === 'error' && (
              <div className="mb-6 p-4 bg-red-600 rounded-lg text-white">
                ✗ {formError}
              </div>
            )}

            <form onSubmit={handleContactSubmit} className="space-y-6">
              <input 
                type="text" 
                name="name"
                placeholder="Your Name" 
                value={formData.name}
                onChange={handleFormChange}
                className="w-full p-4 rounded-lg bg-white/20 border border-white/30 placeholder-white/70 focus:outline-none focus:border-white text-base sm:text-lg disabled:opacity-50" 
                required 
                disabled={formStatus === 'loading'}
              />
              <input 
                type="email" 
                name="email"
                placeholder="Your Email" 
                value={formData.email}
                onChange={handleFormChange}
                className="w-full p-4 rounded-lg bg-white/20 border border-white/30 placeholder-white/70 focus:outline-none focus:border-white text-base sm:text-lg disabled:opacity-50" 
                required 
                disabled={formStatus === 'loading'}
              />
              <textarea 
                name="message"
                placeholder="Your Message" 
                rows={5} 
                value={formData.message}
                onChange={handleFormChange}
                className="w-full p-4 rounded-lg bg-white/20 border border-white/30 placeholder-white/70 focus:outline-none focus:border-white text-base sm:text-lg disabled:opacity-50" 
                required 
                disabled={formStatus === 'loading'}
              />
              <button 
                type="submit" 
                className="bg-[#425a1C] text-white px-8 py-4 rounded-lg font-semibold hover:bg-black transition min-h-[48px] w-full sm:w-auto text-base sm:text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={formStatus === 'loading'}
              >
                {formStatus === 'loading' ? 'Sending...' : 'Send Message'}
              </button>
            </form>
            <p className="mt-8 text-sm sm:text-base opacity-80">We'll get back to you soon. Thank you!</p>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-[#425a1C] text-white py-8 text-center">
          <p>© {new Date().getFullYear()} DM Architect Design+ Interiors. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}
