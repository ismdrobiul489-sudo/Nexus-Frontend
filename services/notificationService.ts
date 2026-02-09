import { LocalNotifications } from '@capacitor/local-notifications';

export const notificationService = {
    // 1. Request Permission
    requestPermissions: async () => {
        try {
            const result = await LocalNotifications.requestPermissions();
            return result.display === 'granted';
        } catch (error) {
            console.error('Error requesting notification permissions:', error);
            return false;
        }
    },

    // 2. Check Permission
    checkPermissions: async () => {
        try {
            const status = await LocalNotifications.checkPermissions();
            return status.display === 'granted';
        } catch (error) {
            console.error('Error checking notification permissions:', error);
            return false;
        }
    },

    // 3. Send Notification
    sendNotification: async (title: string, body: string, id: number = Math.floor(Math.random() * 100000)) => {
        try {
            // Check permission first
            const status = await LocalNotifications.checkPermissions();

            if (status.display !== 'granted') {
                console.warn('Notification permission not granted. Skipping notification.');
                return;
            }

            await LocalNotifications.schedule({
                notifications: [
                    {
                        title: title,
                        body: body,
                        id: id,
                        schedule: { at: new Date(Date.now() + 100) }, // Immediate
                        sound: 'default',
                        actionTypeId: '',
                        extra: null,
                        smallIcon: 'ic_stat_icon', // Ensure this icon exists in android/app/src/main/res/drawable
                        iconColor: '#3b82f6' // Blue color
                    }
                ]
            });
            console.log(`[Notification] Sent: ${title} - ${body}`);
        } catch (error) {
            console.error('Error sending notification:', error);
        }
    },

    // 4. Convenience Methods
    sendSuccess: async (assistantName: string, message: string = "Task completed successfully.") => {
        await notificationService.sendNotification(
            `✅ ${assistantName}`,
            message
        );
    },

    sendError: async (assistantName: string, error: string) => {
        await notificationService.sendNotification(
            `❌ ${assistantName} Failed`,
            `Error: ${error}`
        );
    }
};
