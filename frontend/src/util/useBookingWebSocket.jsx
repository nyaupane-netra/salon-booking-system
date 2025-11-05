import { useEffect, useState, useCallback } from 'react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { useSelector } from 'react-redux';

/**
 * Custom hook for real-time booking updates via WebSocket
 * @param {string} type - 'customer' or 'salon'
 * @param {Function} onBookingUpdate - Callback function when booking update is received
 * @returns {Object} - { connected, error }
 */
const useBookingWebSocket = (type, onBookingUpdate) => {
  const auth = useSelector((store) => store.auth);
  const [stompClient, setStompClient] = useState(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  // Get user ID based on type
  const getUserId = useCallback(() => {
    if (type === 'customer') {
      return auth.user?.id;
    } else if (type === 'salon') {
      // Try different possible paths for salon ID
      return auth.user?.salon?.id || auth.user?.salonId || auth.salon?.id;
    }
    return null;
  }, [type, auth.user, auth.salon]);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) return;

    const sock = new SockJS('http://localhost:5009/api/notifications/ws');
    const stomp = Stomp.over(sock);
    
    // Disable debug logging in production
    stomp.debug = null;
    
    setStompClient(stomp);
  }, [getUserId]);

  useEffect(() => {
    if (!stompClient) return;

    const userId = getUserId();
    if (!userId) return;

    const subscriptionPath = `/booking/${type}/${userId}`;

    stompClient.connect(
      {},
      () => {
        console.log(`Connected to booking WebSocket for ${type}:`, userId);
        setConnected(true);
        setError(null);

        stompClient.subscribe(
          subscriptionPath,
          (payload) => {
            try {
              const bookingUpdate = JSON.parse(payload.body);
              console.log('Booking update received:', bookingUpdate);
              
              if (onBookingUpdate) {
                onBookingUpdate(bookingUpdate);
              }
            } catch (err) {
              console.error('Error parsing booking update:', err);
              setError('Failed to parse booking update');
            }
          },
          (error) => {
            console.error('Subscription error:', error);
            setError('Failed to subscribe to booking updates');
          }
        );
      },
      (error) => {
        console.error('WebSocket connection error:', error);
        setConnected(false);
        setError('Failed to connect to booking WebSocket');
      }
    );

    return () => {
      if (stompClient?.connected) {
        try {
          stompClient.unsubscribe(subscriptionPath);
        } catch (e) {
          console.warn('Error unsubscribing:', e);
        }
        stompClient.disconnect(() => {
          console.log('Disconnected from booking WebSocket');
          setConnected(false);
        });
      }
    };
  }, [stompClient, getUserId, type, onBookingUpdate]);

  return { connected, error, stompClient };
};

export default useBookingWebSocket;

