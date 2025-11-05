import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import SockJS from "sockjs-client";
import Stomp from "stompjs";
import {
  addNotification,
  fetchNotificationsByUser,
} from "../../../Redux/Notifications/action";
import NotificationCard from "./NotificationCard";

const Notification = ({type}) => {
  const dispatch = useDispatch();
  const auth = useSelector((store) => store.auth);
  const notification = useSelector((store) => store.notification);

  const [stompClient, setStompClient] = useState(null);
  const [connected, setConnected] = useState(false);

  // Load existing notifications on mount
  useEffect(() => {
    if (auth.user?.id && type === "USER") {
      dispatch(fetchNotificationsByUser({
        userId: auth.user.id,
        jwt: localStorage.getItem("jwt")
      }));
    }
  }, [auth.user?.id, type, dispatch]);

  // Initialize WebSocket connection
  useEffect(() => {
    if (!auth.user?.id) return;

    const sock = new SockJS("http://localhost:5009/api/notifications/ws");
    const stomp = Stomp.over(sock);
    
    // Disable debug logging
    stomp.debug = null;
    
    setStompClient(stomp);

    return () => {
      if (stomp?.connected) {
        stomp.disconnect(() => {
          console.log("Disconnected from WebSocket");
        });
      }
    };
  }, [auth.user?.id]);

  // Handle incoming messages
  const onMessageReceive = useCallback((payload) => {
    try {
      console.log("New notification received", payload);
      const receivedNotification = JSON.parse(payload.body);
      console.log("Parsed notification:", receivedNotification);
      dispatch(addNotification(receivedNotification));
    } catch (error) {
      console.error("Error parsing notification:", error);
    }
  }, [dispatch]);

  // Subscribe to notifications
  useEffect(() => {
    if (!stompClient || !auth.user?.id) return;

    const subscriptionPath = type === "USER" 
      ? `/notification/user/${auth.user.id}`
      : `/notification/salon/${auth.user.salon?.id || auth.user.salonId}`;

    stompClient.connect(
      {},
      () => {
        console.log("WebSocket connected, subscribing to:", subscriptionPath);
        setConnected(true);
        
        stompClient.subscribe(
          subscriptionPath,
          onMessageReceive,
          (error) => {
            console.error("Subscription error:", error);
            setConnected(false);
          }
        );
      },
      (error) => {
        console.error("WebSocket connection error:", error);
        setConnected(false);
      }
    );

    return () => {
      if (stompClient?.connected) {
        try {
          stompClient.unsubscribe(subscriptionPath);
        } catch (e) {
          console.warn("Error unsubscribing:", e);
        }
        stompClient.disconnect(() => {
          console.log("Disconnected from WebSocket");
          setConnected(false);
        });
      }
    };
  }, [stompClient, auth.user, type, onMessageReceive]);

  return (
    <div className="flex justify-center px-5 md:px-20 py-5 md:py-10 animate-fade-in">
      <div className="space-y-5 w-full lg:w-1/2">
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-2xl font-bold text-center">Notifications</h1>
          {connected && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live updates</span>
            </div>
          )}
        </div>
        
        {notification.loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-color"></div>
          </div>
        ) : notification.notifications.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <p>No notifications yet</p>
            {!connected && (
              <p className="text-sm mt-2 text-gray-400">Connecting to real-time updates...</p>
            )}
          </div>
        ) : (
          notification.notifications.map((item, index) => (
            <div key={item.id} className="animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
              <NotificationCard type={type} item={item} />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notification;
