# Notification System Testing Guide

## Overview
The notification system uses WebSocket for real-time updates. Here's how to test if it's working correctly.

## Prerequisites
1. **Backend Services Running:**
   - Notifications service (port 5009 or configured port)
   - Booking service
   - User service
   - Gateway server (if using)

2. **Frontend Running:**
   - React app should be running
   - User should be logged in

## Testing Steps

### 1. Check WebSocket Connection

#### In Browser Console:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Navigate to `/notifications` page
4. Look for these messages:
   ```
   ✅ "WebSocket connected, subscribing to: /notification/user/{userId}"
   ✅ "Subscribed to notifications for user ID: {userId}"
   ```

#### If Not Connected:
- Check for errors like:
  - "WebSocket connection error"
  - "Failed to connect to booking WebSocket"
- Verify backend notification service is running
- Check if WebSocket endpoint is accessible: `http://localhost:5009/api/notifications/ws`

### 2. Check UI Indicators

#### On Notifications Page:
- Look for a **green "Live updates" indicator** with a pulsing dot
- This confirms WebSocket is connected

#### If No Indicator:
- WebSocket connection failed
- Check browser console for errors
- Verify user is logged in

### 3. Test Real-Time Booking Notifications

#### Method 1: Create a New Booking
1. **As Customer:**
   - Log in as a customer
   - Create a new booking
   - Go to `/notifications` page
   - You should see a notification appear **instantly** (without refreshing)

2. **As Salon Owner:**
   - Log in as salon owner
   - In another browser/tab, a customer creates a booking
   - Go to salon owner's `/notifications` page
   - You should see a new booking notification appear

#### Method 2: Update Booking Status
1. **As Salon Owner:**
   - Go to Bookings page
   - Cancel or confirm a booking
   - The customer should receive a notification instantly

2. **As Customer:**
   - If salon owner cancels your booking
   - Notification should appear on `/notifications` page immediately

### 4. Check Browser Console Logs

#### When Notification Arrives:
Look for these console messages:
```
✅ "New notification received" {payload}
✅ "Parsed notification:" {notification object}
```

#### When Booking Update Arrives:
```
✅ "Booking update received:" {booking object}
```

### 5. Verify Backend is Sending Notifications

#### Check Backend Logs:
Look for these log messages in the notification service:
```
✅ "Sending notification to user: {userId}"
✅ "Sending booking update to customer: {customerId}"
✅ "Sending booking update to salon: {salonId}"
```

### 6. Test Notification Display

#### On Notifications Page:
- Existing notifications should load on page mount
- New notifications should appear **at the top** or **in the list** without refresh
- Each notification should show:
  - Description
  - Booking details (services)
  - Clickable to view booking

### 7. Test WebSocket Reconnection

#### Simulate Connection Loss:
1. Navigate to notifications page (should connect)
2. Disconnect internet briefly
3. Reconnect internet
4. WebSocket should automatically reconnect
5. Check console for reconnection messages

## Common Issues & Solutions

### Issue: "WebSocket connection error"
**Solution:**
- Check if notification service is running
- Verify WebSocket endpoint: `http://localhost:5009/api/notifications/ws`
- Check CORS settings in backend

### Issue: "No notifications appearing"
**Solution:**
- Check if notifications are being created in backend
- Verify user ID matches in subscription path
- Check Redux store: `store.notification.notifications`
- Look for errors in browser console

### Issue: "Notifications load but no real-time updates"
**Solution:**
- Check WebSocket connection status indicator
- Verify subscription path matches backend sending path
- Check browser console for subscription errors

### Issue: "Connection keeps dropping"
**Solution:**
- Check network stability
- Verify WebSocket timeout settings
- Check if backend is restarting

## Quick Test Checklist

- [ ] WebSocket connects on page load
- [ ] "Live updates" indicator appears
- [ ] Existing notifications load from API
- [ ] New booking creates notification
- [ ] Booking status update creates notification
- [ ] Notification appears without page refresh
- [ ] Notification is clickable and navigates correctly
- [ ] Console shows no errors

## Manual Test Script

1. **Setup:**
   ```
   - Open 2 browser windows
   - Window 1: Login as Customer
   - Window 2: Login as Salon Owner
   ```

2. **Test Notification Creation:**
   ```
   - Customer: Create a booking
   - Salon Owner: Check notifications page
   - Should see new notification appear instantly
   ```

3. **Test Booking Update:**
   ```
   - Salon Owner: Cancel a booking
   - Customer: Check notifications page
   - Should see cancellation notification instantly
   ```

4. **Test Real-Time Booking Updates:**
   ```
   - Customer: Open Bookings page
   - Salon Owner: Cancel customer's booking
   - Customer: Should see booking status update in real-time
   - Customer: Should see notification appear
   ```

## Debug Commands

### Check WebSocket Connection:
```javascript
// In browser console on notifications page
// Check if stompClient exists
console.log("Stomp client:", window.stompClient);
```

### Check Redux Store:
```javascript
// In browser console
// Check notifications in store
console.log("Notifications:", store.getState().notification);
```

### Check Network Tab:
1. Open DevTools → Network tab
2. Filter by "WS" (WebSocket)
3. Look for connection to `/api/notifications/ws`
4. Should show status: "101 Switching Protocols"

## Expected Behavior

### ✅ Working Correctly:
- Green "Live updates" indicator visible
- Notifications appear instantly without refresh
- Console shows connection and message logs
- No errors in console

### ❌ Not Working:
- No "Live updates" indicator
- Notifications only appear after refresh
- Console shows connection errors
- 404 or 500 errors for WebSocket endpoint

