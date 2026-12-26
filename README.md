# Meridian – Distributed Real-Time Food Delivery Order Orchestration Platform

**Meridian** is a distributed, real-time food delivery order orchestration platform designed to coordinate customers, restaurants, and delivery partners through intelligent order allocation, event-driven communication, and AI-powered support.

The platform aims to streamline food delivery operations by combining real-time order management, intelligent delivery-partner assignment, and Retrieval-Augmented Generation (RAG) for context-aware customer support.

---

## Key Features

### 1. Real-Time Order Orchestration
- Coordinates order workflows between customers, restaurants, and delivery partners.
- Provides RESTful APIs for order creation, management, and status updates.
- Maintains synchronized order states throughout the delivery lifecycle.

### 2. Intelligent Delivery Partner Assignment
- Implements a dynamic delivery-partner allocation mechanism.
- Evaluates multiple assignment factors:
  - Delivery partner availability
  - Estimated delivery time (ETA)
  - Current workload
  - Distance from restaurant
  - Restaurant preparation time
- Aims to improve delivery efficiency through optimized order allocation.

### 3. Event-Driven Architecture
- Uses Redis-based event handling for asynchronous workflow coordination.
- Integrates WebSockets for real-time order tracking and status synchronization.
- Enables instant updates across customer, restaurant, and delivery-partner interfaces.

### 4. AI-Powered Support System (RAG)
- Integrates Mistral AI through its API for natural language response generation.
- Uses ChromaDB as a vector database for storing and retrieving relevant knowledge.
- Implements Retrieval-Augmented Generation (RAG) to retrieve relevant policies, FAQs, and support information.
- Generates context-aware responses to assist with customer queries and issue resolution.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, TypeScript |
| Database | PostgreSQL |
| Caching & Event Handling | Redis |
| Real-Time Communication | WebSockets |
| AI Integration | Mistral AI API |
| Vector Database | ChromaDB |
| AI Architecture | Retrieval-Augmented Generation (RAG) |
| API Architecture | RESTful APIs |

---

## System Architecture

```text
                 MERIDIAN PLATFORM
                        |
          +-------------+-------------+
          |             |             |
       Customer      Restaurant    Delivery Partner
          |             |             |
          +-------------+-------------+
                        |
                 React + TypeScript
                        |
                 FastAPI Backend
                        |
          +-------------+-------------+
          |             |             |
      PostgreSQL      Redis       WebSockets
          |             |             |
       Persistent    Event-Based   Real-Time
         Data        Workflows     Updates
                        |
              Intelligent Order
                Orchestration
                        |
              AI-Powered RAG Support
                        |
                 ChromaDB + Mistral AI
```

---

## AI-Powered RAG Workflow

1. Customer submits a support query.
2. The system searches ChromaDB for relevant policies, FAQs, and knowledge-base information.
3. Relevant retrieved context is passed to the Mistral AI API.
4. Mistral AI generates a context-aware response based on the retrieved information.
5. The response is returned to assist the customer with their query.

---

## Project Objectives

- Build a scalable backend for real-time food delivery operations.
- Develop intelligent delivery-partner assignment logic.
- Implement event-driven communication between platform components.
- Provide real-time order tracking and status synchronization.
- Integrate RAG-based AI support for improved issue resolution.

---

## Project Status

Currently under active development.

Future development focuses on improving orchestration logic, optimizing delivery-partner allocation, strengthening real-time communication, and enhancing AI-powered support capabilities.

---

**Built with Python, FastAPI, React, TypeScript, PostgreSQL, Redis, and Mistral AI.**