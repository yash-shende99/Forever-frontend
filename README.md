# OrbitGuardian: AI Space Mission Analyzer

OrbitGuardian is a full-stack, AI-powered system that analyzes rocket telemetry parameters to predict mission classification, required payload propellant (using iterative orbital mechanics), and launch success risk probabilities.

The project features a lightweight Flask backend serving Machine Learning inference (Random Forest and Tsiolkovsky Physics Engines), and a Next.js 14 frontend utilizing Tailwind CSS and dynamic 3D WebGL rendering.

---

## 🚀 How to Run the Project Locally

Because this system uses a separated frontend/backend architecture, you need to run both the Python API and the Next.js development server.

### Step 1: Initialize the Machine Learning Models (First Time Only)
*If you have not generated the training data yet, you must let the AI train itself.*
1. Open a terminal in the root project folder (`SEPM pro/`).
2. Activate your virtual environment (if you are using one):
   ```bash
   .\venv\Scripts\activate
   ```
3. Generate the synthetic `.csv` training data:
   ```bash
   python generate_data.py
   ```
4. Train the ML models and let it save the `.pkl` files:
   ```bash
   python train_model.py
   ```

### Step 2: Start the Python Flask Backend API
1. Open a terminal in the root project folder (`SEPM pro/`).
2. Start the API server:
   ```bash
   python app.py
   ```
*The backend should now be running on `http://localhost:5000`.* Keep this terminal open!

### Step 3: Start the Next.js Cyberpunk Frontend
1. Open a **second, separate terminal window**.
2. Navigate into the `frontend` folder:
   ```bash
   cd frontend
   ```
3. Install the Node dependencies (if you haven't yet):
   ```bash
   npm install
   ```
4. Start the frontend React server:
   ```bash
   npm run dev
   ```
*The development server will usually start on `http://localhost:3000` or `http://localhost:3001`.*

### Step 4: Launch the App
Open your web browser and go to the link provided by the frontend terminal (e.g. `http://localhost:3001`). You are now ready to analyze telemetry parameters!

---

## Included Tech Stack
* **Frontend:** Next.js 14, React 18, Tailwind CSS, Recharts, react-globe.gl
* **Backend:** Python 3, Flask, Flask-CORS
* **Machine Learning & Physics:** Scikit-Learn (Random Forest), NumPy, SHAP (Explainable AI), Iterative Tsiolkovsky Equation formulas.

<!-- update 2411 -->

<!-- update 8104 -->
