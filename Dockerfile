FROM node:22-alpine AS interface
WORKDIR /interface
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
WORKDIR /backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/resort resort
COPY --from=interface /interface/dist interface
CMD ["uvicorn", "resort.main:app", "--host", "0.0.0.0", "--port", "8000"]
