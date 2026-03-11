import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, mean_squared_error
import pickle
import os

print("Loading data...")
if not os.path.exists('space_missions.csv'):
    print("Run generate_data.py first.")
    exit(1)

df = pd.read_csv('space_missions.csv')

encoders = {}
categorical_cols = ['Rocket_Name', 'Orbit_Type', 'Launch_Site']
for col in categorical_cols:
    le = LabelEncoder()
    df[col] = le.fit_transform(df[col])
    encoders[col] = le

X = df[['Rocket_Name', 'Payload_Weight_kg', 'Orbit_Type', 'Launch_Site']]

print("Training Category Model (OrbitGuardian)...")
y_cat = df['Mission_Category']
X_train_c, X_test_c, y_train_c, y_test_c = train_test_split(X, y_cat, test_size=0.2, random_state=42)
cat_model = RandomForestClassifier(n_estimators=100, random_state=42)
cat_model.fit(X_train_c, y_train_c)
print(f"Category Model Accuracy: {accuracy_score(y_test_c, cat_model.predict(X_test_c)):.2f}")

print("Training Fuel Model (FuelOptimus)...")
y_fuel = df['Fuel_Tons']
X_train_f, X_test_f, y_train_f, y_test_f = train_test_split(X, y_fuel, test_size=0.2, random_state=42)
fuel_model = LinearRegression()
fuel_model.fit(X_train_f, y_train_f)
print(f"Fuel Model MSE: {mean_squared_error(y_test_f, fuel_model.predict(X_test_f)):.2f}")

print("Training Success Model (LaunchWatch)...")
y_succ = df['Launch_Success']
X_train_s, X_test_s, y_train_s, y_test_s = train_test_split(X, y_succ, test_size=0.2, random_state=45) # different split seed for variance
succ_model = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42)
succ_model.fit(X_train_s, y_train_s)
print(f"Success Model Accuracy: {accuracy_score(y_test_s, succ_model.predict(X_test_s)):.2f}")

with open('rocket_model.pkl', 'wb') as f:
    pickle.dump(cat_model, f)
with open('fuel_model.pkl', 'wb') as f:
    pickle.dump(fuel_model, f)
with open('success_model.pkl', 'wb') as f:
    pickle.dump(succ_model, f)
with open('encoders.pkl', 'wb') as f:
    pickle.dump(encoders, f)

print("Saved all models and encoders.")
