# CheapComb

Aplicación móvil multiplataforma y plataforma backend diseñada para localizar, comparar y monitorizar en tiempo real los precios de carburantes en estaciones de servicio de toda España.

> **Enfoque de ingeniería:** Proyecto desarrollado de extremo a extremo (Mobile + API REST + ETL Worker + Despliegue en VPS) priorizando la tolerancia a fallos ante caídas de servicios externos, la optimización de consultas geoespaciales y una experiencia de usuario fluida sin bloqueos.

---

## Capturas de Pantalla

| Exploración y Filtros | Gestión de Favoritos | Alertas de Precio |
| :---: | :---: | :---: |
| ![Exploración](./assets/screenshots/home.png) | ![Favoritos](./assets/screenshots/favoritos.png) | ![Alertas](./assets/screenshots/alertas.png) |

---

## Arquitectura del Sistema

El ecosistema está completamente contenedorizado y desplegado en un servidor VPS privado, dividido en cuatro servicios desacoplados:

1. **Cliente Móvil (React Native + Expo Router):** Interfaz nativa compilada mediante EAS Build. Implementa paginación infinita, cálculo de distancias en cliente mediante la fórmula de Haversine y ordenación multicriterio (*Precio*, *Distancia* y algoritmo *Mix* ponderado).
2. **API REST (FastAPI + SQLAlchemy):** Backend asíncrono de alto rendimiento que expone los endpoints de consulta geoespacial, gestión de dispositivos anónimos y CRUD de favoritos/alertas.
3. **ETL Worker Tolerante a Fallos (Python + Schedule):** Servicio en segundo plano que ingesta periódicamente los datos oficiales del Ministerio para la Transición Ecológica. Implementa operaciones atómicas **Upsert** (`ON CONFLICT DO UPDATE`) en PostgreSQL para actualizar precios sin pérdida de disponibilidad ante caídas del servidor gubernamental.
4. **Base de Datos e Infraestructura (PostgreSQL + Docker + Nginx Proxy Manager):** Persistencia relacional protegida tras un proxy inverso con renovación automática de certificados SSL/TLS mediante Let's Encrypt.

---

## Características Principales y Retos Resueltos

* **Algoritmo de Ordenación Inteligente:** Combina el coste por litro y la distancia real desde las coordenadas GPS del usuario para recomendar la opción más rentable (`Mix`).
* **Prevención de Condiciones de Carrera (Race Conditions):** Filtrado inmutable en la concatenación del estado del `FlatList` para evitar duplicados de nodos durante el *scroll* rápido en paginación infinita.
* **Resiliencia en Ingesta de Datos (ETL):** Manejo de excepciones HTTP 500 de la API pública externa manteniendo íntegros los últimos registros válidos en base de datos sin interrumpir el servicio al usuario final.
* **Sistema de Alertas Personalizadas:** Permite definir umbrales de precio objetivo por tipo de carburante (*Gasolina 95 E5, 98, Gasóleo A, Premium, GLP*) con evaluación automática en cada ciclo de actualización del worker.
* **Onboarding y Persistencia Local:** Flujo de bienvenida nativo controlado mediante guardián de estado y almacenamiento persistente en disco (`AsyncStorage`).

---

## Stack Tecnológico

**Frontend (Mobile)**
* React Native & Expo SDK (Development Builds / EAS)
* Expo Router (Navegación basada en archivos)
* Expo Location & Expo Application
* AsyncStorage

**Backend & Data Engineering**
* Python 3.11+ & FastAPI
* SQLAlchemy ORM & Psycopg2
* PostgreSQL
* HTTPX & Schedule (Pipeline ETL)

**DevOps & Despliegue**
* Docker & Docker Compose
* Portainer (Gestión de contenedores y stacks)
* Nginx Proxy Manager & Let's Encrypt (HTTPS)

---

## Instalación y Despliegue Local

### 1. Requisitos previos
* Node.js (v18+) y npm/yarn
* Docker y Docker Compose
* Expo CLI / Android Studio o dispositivo físico con compilación de desarrollo

### 2. Levantar el Backend y la Base de Datos
```bash
# Clonar el repositorio
git clone https://github.com/DavidDomenech420/CheapComb.git
cd CheapComb/backend

# Configurar variables de entorno
cp .env.example .env

# Levantar API, PostgreSQL y Worker ETL
docker-compose up -d --build
```

### 3. Ejecutar la Aplicación Móvil
```bash
cd ../frontend

# Instalar dependencias
npm install

# Arrancar el servidor de desarrollo para el cliente nativo
npx expo start --dev-client
```

---

## Endpoints Principales de la API

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/gasolineras/` | Obtiene estaciones paginadas (`skip`, `limit`) ordenadas por `precio`, `distancia` o `mix`. |
| `POST` | `/dispositivo/` | Registra o actualiza el identificador único del dispositivo móvil. |
| `GET` | `/favoritos/{id_usuario}` | Lista las estaciones guardadas por el usuario. |
| `POST` | `/gasolineras_favoritas/` | Añade una estación a la lista de favoritos. |
| `DELETE` | `/gasolineras_favoritas/{id}` | Elimina una estación de favoritos. |
| `GET` | `/favoritos/alertas/{user}/{id}` | Consulta las alertas de precio activas para una estación concreta. |
| `POST` | `/alerta/gasolinera/` | Crea una nueva regla de notificación por bajada de precio. |

---

## Hoja de Ruta (Próximos Pasos)

- [ ] Integración de notificaciones Push nativas con Firebase Cloud Messaging (FCM) conectadas al evaluador de alertas del worker.
- [ ] Vista de mapa interactivo con marcadores agrupados (clustering) por código de color según rango de precio.
- [ ] Histórico de evolución de precios por estación mediante gráficas.

---

## Autor

**David Domenech**  
*Desarrollador Full-Stack & Estudiante de Ingeniería Informática*  
[![GitHub](https://img.shields.io/badge/GitHub-DavidDomenech420-181717?style=flat&logo=github)](https://github.com/DavidDomenech420)