# Salon Booking System

A full-stack microservices-based salon booking application built with Spring Boot and React.

## 🚀 Features

- **User Management**: Customer and salon owner registration and authentication
- **Salon Management**: Salon owners can register and manage their salons
- **Service Management**: Add and manage salon services
- **Booking System**: Real-time booking with payment integration
- **Notifications**: Real-time WebSocket notifications for bookings and updates
- **Payment Integration**: Support for Razorpay and Stripe payment gateways
- **Microservices Architecture**: Built with Spring Cloud, Eureka, and Feign

## 🏗️ Architecture

### Backend (Microservices)
- **Eureka Server**: Service discovery and registration
- **API Gateway**: Centralized routing and load balancing
- **User Service**: User authentication and management (Keycloak integration)
- **Salon Service**: Salon registration and management
- **Category Service**: Service category management
- **Service Offering Service**: Salon service offerings
- **Booking Service**: Booking creation and management
- **Payment Service**: Payment processing (Razorpay & Stripe)
- **Notifications Service**: Real-time notifications via WebSocket

### Frontend
- **React.js**: Modern UI with Redux for state management
- **Material-UI**: Component library
- **WebSocket**: Real-time updates for bookings and notifications

## 📋 Prerequisites

- Java 17 or higher
- Maven 3.6+
- Node.js 16+ and npm
- MySQL 8.0+
- RabbitMQ
- Keycloak Server
- Redis (optional, for caching)

## 🔧 Setup Instructions

### Backend Setup

1. **Start MySQL Database**
   ```bash
   # Ensure MySQL is running on localhost:3306
   ```

2. **Start RabbitMQ**
   ```bash
   # Ensure RabbitMQ is running on localhost:5672
   ```

3. **Start Keycloak**
   ```bash
   # Configure Keycloak on localhost:8080
   # See backend (microservices)/user-service/KEYCLOAK_SETUP.md for details
   ```

4. **Start Eureka Server**
   ```bash
   cd "backend (microservices)/eurekaserver"
   mvn spring-boot:run
   ```
   Eureka Dashboard: http://localhost:8070

5. **Start API Gateway**
   ```bash
   cd "backend (microservices)/gateway-server"
   mvn spring-boot:run
   ```
   Gateway: http://localhost:5009

6. **Start Microservices** (in separate terminals)
   ```bash
   # User Service
   cd "backend (microservices)/user-service"
   mvn spring-boot:run

   # Salon Service
   cd "backend (microservices)/salon"
   mvn spring-boot:run

   # Category Service
   cd "backend (microservices)/category"
   mvn spring-boot:run

   # Service Offering Service
   cd "backend (microservices)/service-offering"
   mvn spring-boot:run

   # Booking Service
   cd "backend (microservices)/booking"
   mvn spring-boot:run

   # Payment Service
   cd "backend (microservices)/payment"
   mvn spring-boot:run

   # Notifications Service
   cd "backend (microservices)/notifications"
   mvn spring-boot:run
   ```

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm start
   ```
   Frontend: http://localhost:3000

## 🔐 Configuration

### Database
Update database credentials in each service's `application.yml`:
```yaml
spring:
  datasource:
    url: "jdbc:mysql://localhost:3306/salon_bookingdb?createDatabaseIfNotExist=true"
    username: root
    password: YOUR_PASSWORD
```

### Keycloak
Configure Keycloak realm settings. See `backend (microservices)/user-service/KEYCLOAK_SETUP.md`

### Payment Gateways
Add your payment gateway credentials in:
- `backend (microservices)/booking/src/main/resources/application.yml` (Razorpay)
- `backend (microservices)/payment/src/main/resources/application.yml` (Stripe)

## 📦 Service Ports

| Service | Port |
|---------|------|
| Eureka Server | 8070 |
| API Gateway | 5009 |
| User Service | 5001 |
| Salon Service | 5002 |
| Category Service | 5004 |
| Service Offering Service | 5005 |
| Booking Service | 5003 |
| Payment Service | 5006 |
| Notifications Service | 5007 |

## 🧪 Testing

### Backend Tests
```bash
cd "backend (microservices)/[service-name]"
mvn test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📝 API Documentation

API endpoints are accessible through the Gateway:
- Base URL: `http://localhost:5009/api`

## 🔄 Real-time Features

- **WebSocket Notifications**: Real-time booking updates and notifications
- **Booking Updates**: Live booking status changes
- **Notifications**: Instant notifications for users and salon owners

## 🛠️ Tech Stack

### Backend
- Spring Boot 3.4.0
- Spring Cloud 2024.0.0-RC1
- Spring Cloud Netflix Eureka
- Spring Cloud OpenFeign
- Spring WebSocket (SockJS, STOMP)
- JPA / Hibernate
- MySQL
- RabbitMQ
- Keycloak
- Maven

### Frontend
- React.js
- Redux
- Material-UI
- Axios
- SockJS / STOMP.js
- Formik / Yup
- Tailwind CSS

## 👥 User Roles

- **CUSTOMER**: Can browse salons, book services, view bookings
- **SALON_OWNER**: Can manage salon, services, view bookings, update booking status
- **ADMIN**: System administration (if implemented)

## 📄 License

This project is part of a Senior Seminar course project.

## 🤝 Contributing

This is a course project. For questions or suggestions, please contact the project maintainer.

## 📧 Contact

For issues or questions, please open an issue in the GitHub repository.

---

**Note**: Make sure to configure all environment variables and API keys before running the application. Do not commit sensitive credentials to the repository.
