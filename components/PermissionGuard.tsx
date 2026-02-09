
import React, { useEffect, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { NativeSettings, AndroidSettings } from 'capacitor-native-settings';
import { Shield, Check, Bell, Zap, Play, Folder, ChevronRight, Settings } from 'lucide-react';
import { notificationService } from '../services/notificationService';

interface PermissionGuardProps {
    children: React.ReactNode;
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({ children }) => {
    const [hasPermissions, setHasPermissions] = useState(false);
    const [checking, setChecking] = useState(true);

    // Checks
    const [notifGranted, setNotifGranted] = useState(false);
    const [storageGranted, setStorageGranted] = useState(false);

    useEffect(() => {
        checkPermissions();
    }, []);

    const checkPermissions = async () => {
        try {
            // Web Bypass: If not native, grant all
            const { Capacitor } = await import('@capacitor/core');
            if (Capacitor.getPlatform() === 'web') {
                setHasPermissions(true);
                setChecking(false);
                return;
            }

            // 1. Check Notifications
            const notifStatus = await LocalNotifications.checkPermissions();
            const isNotifGranted = notifStatus.display === 'granted';
            setNotifGranted(isNotifGranted);

            // 2. Check Storage
            let isStorageGranted = false;
            try {
                const storageStatus = await Filesystem.checkPermissions();
                isStorageGranted = storageStatus.publicStorage === 'granted';
            } catch (e) {
                console.warn("Storage check failed", e);
            }
            setStorageGranted(isStorageGranted);

            // If all critical permissions are granted
            if (isNotifGranted && isStorageGranted) {
                setHasPermissions(true);
            }
        } catch (e) {
            console.error("Permission Check Failed", e);
            // Fallback for web dev if checkPermissions fails totally
            setHasPermissions(true);
        } finally {
            setChecking(false);
        }
    };

    const handleGrantAll = async () => {
        // 1. Request Notifications
        const requested = await notificationService.requestPermissions();
        if (requested) {
            setNotifGranted(true);
        }

        // 2. Request Storage
        try {
            const storageReq = await Filesystem.requestPermissions();
            if (storageReq.publicStorage === 'granted') {
                setStorageGranted(true);
            }
        } catch (e) {
            console.error("Storage Request Failed", e);
        }

        // Re-check everything
        checkPermissions();
    };

    const openSettings = async () => {
        try {
            await NativeSettings.openAndroid({
                option: AndroidSettings.ApplicationDetails,
            });
        } catch (e) {
            console.error("Failed to open settings", e);
            alert('Please go to Android Settings > Apps > Nexus ASM > Permissions.');
        }
    };

    const openBatterySettings = async () => {
        try {
            await NativeSettings.openAndroid({
                option: AndroidSettings.BatteryOptimization,
            });
        } catch (e) {
            console.error("Failed to open battery settings", e);
            // Fallback to general settings
            openSettings();
        }
    };

    // If loading, show nothing or splash
    if (checking) return null;

    // If permissions granted, render app
    if (hasPermissions) return <>{children}</>;

    // Otherwise, show Blocking Permission Screen
    return (
        <div className="fixed inset-0 z-[100] bg-white dark:bg-[#101622] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-6 text-blue-600 dark:text-blue-400">
                <Shield size={40} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Permission Required
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-sm">
                To ensure automation runs 24/7 without interruption, Nexus ASM needs the following permissions.
            </p>

            <div className="w-full max-w-xs space-y-4 mb-8">
                {/* Permission Item: Notifications */}
                <div
                    onClick={openSettings}
                    className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 active:bg-gray-100 dark:active:bg-gray-700 transition-colors cursor-pointer"
                >
                    <div className={`p-2 rounded-full ${notifGranted ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        {notifGranted ? <Check size={20} /> : <Bell size={20} />}
                    </div>
                    <div className="text-left flex-1">
                        <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm">Persistent Status</h3>
                        <p className="text-xs text-gray-500">Shows "App is Running" notification</p>
                    </div>
                    {!notifGranted && <ChevronRight size={16} className="text-gray-400" />}
                </div>

                {/* Permission Item: Storage */}
                <div
                    onClick={openSettings}
                    className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 active:bg-gray-100 dark:active:bg-gray-700 transition-colors cursor-pointer"
                >
                    <div className={`p-2 rounded-full ${storageGranted ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        {storageGranted ? <Check size={20} /> : <Folder size={20} />}
                    </div>
                    <div className="text-left flex-1">
                        <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm">Storage Access</h3>
                        <p className="text-xs text-gray-500">{storageGranted ? 'Allowed' : 'Required for logs & media'}</p>
                    </div>
                </div>

                {/* Critical Item: Battery Optimization */}
                <div
                    onClick={openBatterySettings}
                    className="flex items-center gap-4 p-4 rounded-xl border border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 active:bg-red-100 dark:active:bg-red-900/20 transition-colors cursor-pointer"
                >
                    <div className="p-2 rounded-full bg-red-100 text-red-600">
                        <Zap size={20} />
                    </div>
                    <div className="text-left flex-1">
                        <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm">Stop Battery Optimization</h3>
                        <p className="text-xs text-gray-500">REQUIRED for background work. Click to fix.</p>
                    </div>
                    <Settings size={16} className="text-gray-400" />
                </div>
            </div>

            <button
                onClick={handleGrantAll}
                className="w-full max-w-xs py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-blue-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
                <Play size={20} />
                Grant & Start
            </button>

            <button
                onClick={openSettings}
                className="mt-4 text-xs text-gray-500 font-medium hover:text-blue-500 transition-colors"
            >
                Open System Settings
            </button>
        </div >
    );
};

export default PermissionGuard;
