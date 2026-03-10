from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import pickle
import numpy as np
import shap
import re

app = Flask(__name__)
CORS(app)

# Load models and encoders
try:
    with open('rocket_model.pkl', 'rb') as f:
        model = pickle.load(f)
    with open('fuel_model.pkl', 'rb') as f:
        fuel_model = pickle.load(f)
    with open('success_model.pkl', 'rb') as f:
        success_model = pickle.load(f)
    with open('encoders.pkl', 'rb') as f:
        encoders = pickle.load(f)
        
    explainer = shap.TreeExplainer(model)
except Exception as e:
    print(f"Error loading models/encoders/shap: {e}")
    model, fuel_model, success_model, encoders, explainer = None, None, None, None, None

ROCKET_COSTS = {
    'Falcon 9': 62.0, 'Atlas V': 109.0, 'Ariane 5': 175.0, 
    'PSLV': 15.0, 'Delta IV Heavy': 350.0, 'Electron': 7.5
}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if model is None or encoders is None:
        return jsonify({'error': 'Models not loaded.'}), 500

    try:
        data = request.json
        rocket_name = data.get('rocket_name')
        payload_weight = float(data.get('payload_weight'))
        orbit_type = data.get('orbit_type')
        launch_site = data.get('launch_site')
        
        rocket_encoded = encoders['Rocket_Name'].transform([rocket_name])[0]
        orbit_encoded = encoders['Orbit_Type'].transform([orbit_type])[0]
        site_encoded = encoders['Launch_Site'].transform([launch_site])[0]
        
        features = np.array([[rocket_encoded, payload_weight, orbit_encoded, site_encoded]])
        
        # 1. OrbitGuardian
        prediction = model.predict(features)[0]
        probabilities = model.predict_proba(features)[0]
        confidence = max(probabilities) * 100
        
        reason = "Based on typical patterns for this weight and orbit."
        if prediction == "Surveillance" and (orbit_type in ["LEO", "SSO"]):
            reason = f"The {orbit_type} orbit is ideal for imaging satellites, and the weight matches spy satellites."
        elif prediction == "Commercial" and orbit_type == "GEO":
            reason = "Heavy payloads to Geostationary Orbit (GEO) are characteristic of large communication satellites."
        elif prediction == "Scientific" and orbit_type == "DeepSpace":
            reason = "Deep space missions are overwhelmingly scientific exploration probes."

        base_cost = ROCKET_COSTS.get(rocket_name, 50.0)
        estimated_cost = base_cost + (payload_weight * 0.005)

        # 2. FuelOptimus (Iterative Tsiolkovsky Rocket Equation)
        delta_v_map = {'LEO': 9500, 'SSO': 10000, 'MEO': 11500, 'GEO': 12500, 'DeepSpace': 13500}
        dv = delta_v_map.get(orbit_type, 9500)
        
        isp_map = {'Falcon 9': 311, 'PSLV': 290, 'Atlas V': 338, 'Delta IV Heavy': 412, 'Electron': 295, 'Ariane 5': 432}
        ve = isp_map.get(rocket_name, 300) * 9.81
        
        dv_stage = dv / 2.0
        R = np.exp(dv_stage / ve)
        denom = 1.1 - 0.1 * R
        
        if denom <= 0: # Fallback to 3 stages for high energy orbits
            dv_stage = dv / 3.0
            R = np.exp(dv_stage / ve)
            denom = 1.1 - 0.1 * R
            m_prop_3 = (payload_weight * (R - 1)) / denom
            m_stage_3 = payload_weight + 1.1 * m_prop_3
            m_prop_2 = (m_stage_3 * (R - 1)) / denom
            m_stage_2 = m_stage_3 + 1.1 * m_prop_2
            m_prop_1 = (m_stage_2 * (R - 1)) / denom
            total_fuel_kg = m_prop_1 + m_prop_2 + m_prop_3
        else:
            m_prop_2 = (payload_weight * (R - 1)) / denom
            m_stage_2 = payload_weight + 1.1 * m_prop_2
            m_prop_1 = (m_stage_2 * (R - 1)) / denom
            total_fuel_kg = m_prop_1 + m_prop_2
            
        fuel_tons = total_fuel_kg / 1000.0
        
        # 3. LaunchWatch
        success_classes = list(success_model.classes_)
        if 1 in success_classes:
            idx = success_classes.index(1)
            success_prob = float(success_model.predict_proba(features)[0][idx]) * 100
        else:
            success_prob = 100.0

        return jsonify({
            'prediction': prediction,
            'confidence': f"{confidence:.1f}%",
            'reason': reason,
            'estimated_cost_millions': f"${estimated_cost:.1f}M",
            'fuel_tons': f"{fuel_tons:.1f}T",
            'success_probability': f"{success_prob:.1f}%"
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/explain', methods=['POST'])
def explain():
    if explainer is None or model is None:
        return jsonify({'error': 'Explainer not loaded'}), 500
        
    try:
        data = request.json
        rocket_name = data.get('rocket_name')
        payload_weight = float(data.get('payload_weight'))
        orbit_type = data.get('orbit_type')
        launch_site = data.get('launch_site')
        
        rocket_encoded = encoders['Rocket_Name'].transform([rocket_name])[0]
        orbit_encoded = encoders['Orbit_Type'].transform([orbit_type])[0]
        site_encoded = encoders['Launch_Site'].transform([launch_site])[0]
        
        features = np.array([[rocket_encoded, payload_weight, orbit_encoded, site_encoded]])
        
        shap_values = explainer.shap_values(features)
        
        pred_idx = model.predict(features)[0]
        class_idx = list(model.classes_).index(pred_idx)
        
        if isinstance(shap_values, list):
            class_shap = shap_values[class_idx][0].tolist()
        else:
            class_shap = shap_values[0, :, class_idx].tolist()
            
        feature_names = ['Rocket', 'Payload Weight', 'Orbit', 'Launch Site']
        
        importance_data = [{"name": name, "value": float(val)} for name, val in zip(feature_names, class_shap)]
        
        return jsonify({
            'importance': importance_data
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/nlp-extract', methods=['POST'])
def nlp_extract():
    try:
        text = request.json.get('text', '').lower()
        
        weight_match = re.search(r'(\d+)\s*(kg|kilograms|tons?)', text)
        payload_weight = 1000
        if weight_match:
            val = float(weight_match.group(1))
            unit = weight_match.group(2)
            if 'ton' in unit: val *= 1000
            payload_weight = val
            
        orbit_type = 'LEO'
        orbits = {'leo': 'LEO', 'low earth': 'LEO', 'geo': 'GEO', 'geostationary': 'GEO', 'sso': 'SSO', 'sun synchronous': 'SSO', 'meo': 'MEO', 'deep space': 'DeepSpace'}
        for k, v in orbits.items():
            if k in text:
                orbit_type = v
                break
                
        rocket_name = 'Falcon 9'
        rockets = ['falcon 9', 'pslv', 'atlas v', 'delta iv heavy', 'electron', 'ariane 5']
        for r in rockets:
            if r in text:
                for r_real in ['Falcon 9', 'PSLV', 'Atlas V', 'Delta IV Heavy', 'Electron', 'Ariane 5']:
                    if r_real.lower() == r: rocket_name = r_real
                break
                
        launch_site = 'Kennedy Space Center'
        sites = ['kennedy', 'vandenberg', 'satish', 'guiana', 'mahia']
        for s in sites:
            if s in text:
                for real_s in ['Kennedy Space Center', 'Vandenberg Space Force Base', 'Satish Dhawan Space Centre', 'Guiana Space Centre', 'Mahia Peninsula']:
                    if real_s.lower().startswith(s): launch_site = real_s
                break
                
        return jsonify({
            'extracted': {
                'rocket_name': rocket_name,
                'payload_weight': payload_weight,
                'orbit_type': orbit_type,
                'launch_site': launch_site
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)
