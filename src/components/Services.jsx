import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ArrowRight, MessageCircle } from 'lucide-react';
import { SERVICES, BUSINESS_INFO } from '../constants/data';
import { useAuth } from '../context/useAuth';
import { openWhatsApp } from '../utils/whatsapp';

const Services = ({ onOpenBooking }) => {
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedService, setSelectedService] = useState(null);
    const { user } = useAuth();

    const categories = useMemo(
        () => ['All', ...new Set(SERVICES.filter(s => s.category).map(s => s.category))],
        []
    );

    const filteredServices = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return SERVICES.filter(service => {
            const matchesCategory = activeCategory === 'All' || service.category === activeCategory;
            const matchesSearch = !q ||
                (service.title || '').toLowerCase().includes(q) ||
                (service.description || '').toLowerCase().includes(q) ||
                (service.category || '').toLowerCase().includes(q);
            return matchesCategory && matchesSearch;
        });
    }, [activeCategory, searchQuery]);

    const handleResetFilters = () => {
        setActiveCategory('All');
        setSearchQuery('');
    };

    return (
        <section id="services" className="py-12 md:py-20 bg-charcoal-900 relative">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />

            <div className="container mx-auto px-6">
                <div className="text-center mb-16">
                    <span className="text-[10px] uppercase tracking-[0.5em] text-gold-500 font-bold block mb-3">Our Expertise</span>
                    <h2 className="font-serif text-4xl md:text-5xl text-white mb-4">Premium Services</h2>
                    <div className="w-16 h-0.5 bg-gold-500 mx-auto rounded-full mb-6" />
                    <p className="text-gray-400 max-w-xl mx-auto text-sm font-light leading-relaxed">
                        From classic cuts to modern styling, we offer a comprehensive range of grooming services tailored for the modern gentleman.
                    </p>
                </div>

                {/* Filters & Search */}
                <div className="flex flex-col lg:flex-row items-center justify-between gap-6 mb-12">
                    <div className="flex overflow-x-auto pb-2 gap-2 w-full lg:w-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                        {categories.map(cat => {
                            const isActive = activeCategory === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setActiveCategory(cat)}
                                    className={`relative shrink-0 px-5 py-2 rounded-full text-[10px] uppercase tracking-widest font-bold transition-colors duration-300 border ${
                                        isActive
                                            ? 'border-gold-500 text-charcoal-950'
                                            : 'bg-white/5 border-white/5 text-gray-400 hover:border-gold-500/30 hover:text-white'
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="servicesCategoryPill"
                                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                            className="absolute inset-0 rounded-full bg-gold-500 shadow-lg shadow-gold-500/20"
                                        />
                                    )}
                                    <span className="relative z-10">{cat}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="w-full lg:w-72 relative group">
                        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-gold-500 transition-colors pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Search services..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white/5 border border-white/5 rounded-xl pl-10 pr-10 py-3 text-white text-xs focus:outline-none focus:border-gold-500/50 transition-colors duration-300"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Stable Grid Transition (no popLayout / per-card layout jumbling) */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeCategory}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
                    >
                        {filteredServices.length > 0 ? (
                            filteredServices.map((service) => {
                                const Icon = service.icon || null;
                                return (
                                    <div
                                        key={service.id}
                                        className="group relative flex flex-col p-5 md:p-8 rounded-2xl bg-charcoal-800/40 backdrop-blur-xl border border-white/10 hover:border-transparent transition-all duration-300 hover:-translate-y-1.5 overflow-hidden shadow-lg hover:shadow-[0_10px_40px_rgba(212,175,55,0.15)]"
                                    >
                                        {/* Animated Border Glow */}
                                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-gold-400 via-transparent to-gold-600 opacity-0 group-hover:opacity-20 transition-opacity duration-500 pointer-events-none" />
                                        <div className="absolute inset-[1px] rounded-2xl bg-charcoal-900 pointer-events-none" />

                                        {Icon && (
                                            <div className="hidden md:block absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.12] group-hover:scale-125 transition-all duration-500 text-gold-500 z-10 pointer-events-none">
                                                <Icon size={140} />
                                            </div>
                                        )}

                                        <div className="relative z-20 flex flex-col flex-1">
                                            {Icon && (
                                                <div className="w-10 h-10 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center text-gold-500 mb-6 border border-white/10 shadow-inner shadow-gold-500/10 group-hover:shadow-gold-500/30 group-hover:text-gold-400 transition-all duration-300">
                                                    <Icon size={24} />
                                                </div>
                                            )}

                                            <span className="text-[9px] uppercase tracking-[0.3em] text-gold-500/80 font-black mb-2 block group-hover:text-gold-400 transition-colors">
                                                {service.category || ''}
                                            </span>
                                            <h3 className="text-2xl font-serif text-white mb-3 group-hover:text-gradient-gold transition-colors duration-300">
                                                {service.title || ''}
                                            </h3>
                                            <p className="text-gray-400 text-sm leading-relaxed mb-8 font-light group-hover:text-gray-300 transition-colors flex-1">
                                                {service.description || ''}
                                            </p>

                                            <div className="flex items-center justify-between pt-6 border-t border-white/10 relative mt-auto">
                                                <div className="absolute top-[-1px] left-0 w-0 h-px bg-gradient-to-r from-gold-500 to-transparent group-hover:w-full transition-all duration-500" />
                                                <span className="text-xl font-serif text-white font-bold min-w-0">
                                                    {user ? (service.price || 'Consult') : <span className="text-sm text-gold-500/60 italic">Login to view</span>}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedService(service)}
                                                    className="text-[9px] uppercase tracking-widest font-black text-gold-500 hover:text-white transition-colors"
                                                >
                                                    Details +
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-full py-16 text-center space-y-4">
                                <p className="text-gray-500 text-base">No services found matching your criteria.</p>
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="btn-outline-gold rounded-full !py-2 !px-6"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Service Details Modal (prevents grid row height shifts) */}
            <AnimatePresence>
                {selectedService && (
                    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedService(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 16 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 16 }}
                            transition={{ duration: 0.2 }}
                            className="relative w-full max-w-md bg-charcoal-900 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl z-10"
                        >
                            <button
                                type="button"
                                onClick={() => setSelectedService(null)}
                                aria-label="Close service details"
                                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            >
                                <X size={18} />
                            </button>

                            <span className="text-[10px] uppercase tracking-[0.3em] text-gold-500 font-bold block mb-2">
                                {selectedService.category}
                            </span>
                            <h3 className="text-3xl font-serif text-white mb-4">{selectedService.title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed mb-6 font-light">
                                {selectedService.description}
                            </p>

                            <div className="p-4 rounded-2xl bg-charcoal-950 border border-white/5 flex items-center justify-between mb-6">
                                <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Pricing</span>
                                <span className="text-lg font-serif font-bold text-gold-500">
                                    {user ? (selectedService.price || 'Consult') : 'Sign in to view'}
                                </span>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedService(null);
                                        if (onOpenBooking) onOpenBooking();
                                    }}
                                    className="flex-1 btn-gold rounded-xl !py-3 flex items-center justify-center gap-2"
                                >
                                    Book Now <ArrowRight size={14} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openWhatsApp(
                                        BUSINESS_INFO.phone,
                                        `Hi, I would like to know more about *${selectedService.title}*.`
                                    )}
                                    className="flex-1 btn-outline-gold rounded-xl !py-3 flex items-center justify-center gap-2"
                                >
                                    <MessageCircle size={14} /> Ask on WhatsApp
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </section>
    );
};

export default Services;
