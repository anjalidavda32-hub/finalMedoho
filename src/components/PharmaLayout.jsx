import { Bell, Menu, AlertTriangle, PackageX, Clock, ShieldAlert } from 'lucide-react';
import PharmaSidebar from './PharmaSidebar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getMedicines, deriveInventoryStatus } from '../features/pharma/mockPharmaStore';

function startOfDay(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
}

function buildNotificationAlerts(medicines) {
    const today = startOfDay(new Date());
    const in30 = new Date(today);
    in30.setDate(in30.getDate() + 30);
    const alerts = [];

    (medicines || []).forEach((med) => {
        const stockStatus = deriveInventoryStatus(med);
        const exp = med?.expiry ? startOfDay(new Date(med.expiry)) : null;
        const validExp = exp && !Number.isNaN(exp.getTime());
        let type = '';
        let label = '';

        if (validExp && exp < today) {
            type = 'expired';
            label = 'Expired';
        } else if (validExp && exp >= today && exp <= in30) {
            type = 'expiring-soon';
            label = 'Expiring in 30 days';
        } else if (stockStatus === 'Out') {
            type = 'out-of-stock';
            label = 'Out of stock';
        } else if (stockStatus === 'Low') {
            type = 'low-stock';
            label = 'Low stock';
        } else {
            return;
        }

        alerts.push({
            id: `${med.id}-${type}`,
            name: med.name || 'Medicine',
            sku: med.sku || '—',
            type,
            label
        });
    });

    return alerts;
}

const PharmaLayout = ({ children }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [user, setUser] = useState({ fullName: '', role: 'Pharmacist' });
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const notificationsRef = useRef(null);

    useEffect(() => {
        const readUser = () => {
            try {
                const raw = localStorage.getItem('currentUser');
                if (!raw) return setUser({ fullName: 'Shrasti', role: 'Pharmacist' });
                const parsed = JSON.parse(raw);
                setUser({
                    fullName: parsed?.fullName || parsed?.name || 'Shrasti',
                    role: parsed?.role || 'Pharmacist'
                });
            } catch {
                setUser({ fullName: 'Shrasti', role: 'Pharmacist' });
            }
        };
        readUser();
        window.addEventListener('storage', readUser);
        return () => window.removeEventListener('storage', readUser);
    }, []);

    useEffect(() => {
        const refreshAlerts = () => {
            setNotifications(buildNotificationAlerts(getMedicines() || []));
        };
        refreshAlerts();
        window.addEventListener('medoho-pharma-store-changed', refreshAlerts);
        return () => window.removeEventListener('medoho-pharma-store-changed', refreshAlerts);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!notificationsRef.current) return;
            if (!notificationsRef.current.contains(event.target)) {
                setNotificationsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const topNotifications = useMemo(() => notifications.slice(0, 8), [notifications]);

    return (
        <div className="flex h-screen w-full bg-[#F8FAFC] overflow-hidden">
            <PharmaSidebar
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
            />

            {/* Mobile Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            <main className="flex-grow flex flex-col h-screen overflow-hidden relative min-w-0">
                <header className="h-16 md:h-20 bg-white border-b border-[#E2E8F0] px-4 md:px-8 flex items-center justify-between z-10 shrink-0 gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            className="lg:hidden p-2 text-[#64748B] hover:bg-slate-50 hover:text-brand-start rounded-xl transition-colors"
                            onClick={() => setIsMobileMenuOpen(true)}
                        >
                            <Menu size={24} />
                        </button>
                    </div>

                    <div className="flex items-center gap-3 md:gap-6 ml-auto">
                        <div className="hidden md:block max-w-[220px] text-right mr-2">
                            <p className="text-[10px] text-[#64748B] font-bold uppercase tracking-[0.15em] leading-tight">
                                WELCOME BACK
                            </p>
                            <p className="text-[16px] font-black text-[#1E293B] leading-tight truncate mt-0.5">
                                {user?.fullName || 'Shrasti'}
                            </p>
                        </div>
                        
                        <div className="relative" ref={notificationsRef}>
                            <button
                                type="button"
                                onClick={() => setNotificationsOpen((v) => !v)}
                                className="relative p-2.5 bg-white rounded-full hover:bg-slate-50 transition-colors"
                                aria-label="Open notifications"
                            >
                                <Bell className="text-[#64748B] hover:text-brand-start transition-colors" size={20} />
                                {notifications.length > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-black leading-[18px] text-center">
                                        {notifications.length > 99 ? '99+' : notifications.length}
                                    </span>
                                )}
                            </button>

                            {notificationsOpen && (
                                <div className="absolute right-0 mt-2 w-[330px] max-w-[90vw] bg-white border border-slate-200 rounded-2xl shadow-xl z-30 overflow-hidden">
                                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                                            Notifications
                                        </p>
                                        <span className="text-[10px] font-bold text-slate-400">
                                            {notifications.length} alerts
                                        </span>
                                    </div>
                                    <div className="max-h-[320px] overflow-y-auto">
                                        {topNotifications.length === 0 ? (
                                            <p className="px-4 py-6 text-sm font-medium text-slate-500 text-center">
                                                No alerts right now.
                                            </p>
                                        ) : (
                                            topNotifications.map((item) => {
                                                const Icon =
                                                    item.type === 'expired'
                                                        ? ShieldAlert
                                                        : item.type === 'out-of-stock'
                                                            ? PackageX
                                                            : item.type === 'expiring-soon'
                                                                ? Clock
                                                                : AlertTriangle;
                                                const tone =
                                                    item.type === 'expiring-soon'
                                                        ? 'text-amber-600 bg-amber-50 border-amber-100'
                                                        : 'text-red-600 bg-red-50 border-red-100';

                                                return (
                                                    <div key={item.id} className="px-4 py-3 border-b last:border-b-0 border-slate-100">
                                                        <div className="flex items-start gap-3">
                                                            <div className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center ${tone}`}>
                                                                <Icon size={16} />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-[13px] font-bold text-slate-800 truncate">{item.name}</p>
                                                                <p className="text-[11px] text-slate-500 mt-0.5">{item.label}</p>
                                                                <p className="text-[10px] text-slate-400 mt-1">{item.sku}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <div className="flex-grow overflow-y-auto min-h-0 min-w-0">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default PharmaLayout;
