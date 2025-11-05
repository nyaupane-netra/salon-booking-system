# Keycloak Configuration Guide

## Current Configuration
- **Keycloak URL**: http://localhost:8080
- **Realm**: master
- **Client ID**: salon-booking-client
- **Client Secret**: OJnM2xZuXpBqmVFSOYryxRBt97PKwinj
- **Admin Username**: admin@gmail.com
- **Admin Password**: admin

## Common 401 Unauthorized Error Causes

### 1. Verify Keycloak is Running
```bash
curl http://localhost:8080
# Should return HTML or redirect to Keycloak
```

### 2. Verify Admin User Exists
- Go to Keycloak Admin Console: http://localhost:8080
- Login with admin credentials
- Navigate to: Users → Search for "admin@gmail.com"
- If user doesn't exist, create it with password "admin"

### 3. Verify Client Configuration

#### Option A: Using Password Grant (Current Setup)
1. Go to: Clients → salon-booking-client
2. Ensure these settings are enabled:
   - **Client authentication**: ON
   - **Direct Access Grants Enabled**: ON (IMPORTANT!)
   - **Standard flow**: ON
3. Verify the **Client secret** matches: `OJnM2xZuXpBqmVFSOYryxRBt97PKwinj`
4. Go to **Service account roles** tab
   - Ensure service account has necessary roles

#### Option B: Using Client Credentials Grant (Recommended for Admin Operations)
1. Go to: Clients → salon-booking-client
2. Enable:
   - **Client authentication**: ON
   - **Service accounts enabled**: ON (IMPORTANT!)
3. Go to **Service account roles** tab
   - Assign `realm-admin` role or necessary admin roles
4. Verify the **Client secret** matches

### 4. Quick Fix: Use Client Credentials Grant

If password grant keeps failing, the code will automatically fallback to `client_credentials` grant type. To use this primarily:

1. In Keycloak Admin Console:
   - Clients → salon-booking-client
   - Enable "Service accounts enabled"
   - Go to "Service account roles" tab
   - Assign `realm-admin` role

2. The backend will automatically try client_credentials if password grant fails.

## Testing Authentication

### Test Password Grant:
```bash
curl -X POST http://localhost:8080/realms/master/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=salon-booking-client" \
  -d "client_secret=OJnM2xZuXpBqmVFSOYryxRBt97PKwinj" \
  -d "grant_type=password" \
  -d "username=admin@gmail.com" \
  -d "password=admin" \
  -d "scope=openid email profile"
```

### Test Client Credentials Grant:
```bash
curl -X POST http://localhost:8080/realms/master/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=salon-booking-client" \
  -d "client_secret=OJnM2xZuXpBqmVFSOYryxRBt97PKwinj" \
  -d "grant_type=client_credentials"
```

## Troubleshooting

1. **Check Keycloak logs** for detailed error messages
2. **Verify client secret** - regenerate if needed
3. **Check realm name** - ensure it's "master"
4. **Verify admin user password** - reset if needed
5. **Enable required grant types** in client settings

## Alternative: Update Configuration

If your Keycloak setup differs, update these constants in `KeycloakUserService.java`:
- `KEYCLOAK_BASE_URL`
- `CLIENT_ID`
- `CLIENT_SECRET`
- `username`
- `password`

