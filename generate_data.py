import pandas as pd
import numpy as np
import random

N = 1000

rockets = ['Falcon 9', 'PSLV', 'Atlas V', 'Delta IV Heavy', 'Electron', 'Ariane 5']
orbit_types = ['LEO', 'SSO', 'MEO', 'GEO', 'DeepSpace']
launch_sites = ['Kennedy Space Center', 'Vandenberg Space Force Base', 'Satish Dhawan Space Centre', 'Guiana Space Centre', 'Mahia Peninsula']

data = []
for _ in range(N):
    category = random.choices(['Surveillance', 'Commercial', 'Scientific'], weights=[0.3, 0.5, 0.2])[0]
    
    if category == 'Surveillance':
        orbit = random.choices(['LEO', 'SSO'], weights=[0.3, 0.7])[0]
        weight = random.randint(300, 3000)
        rocket = random.choice(['Falcon 9', 'PSLV', 'Atlas V'])
        site = random.choices(['Vandenberg Space Force Base', 'Kennedy Space Center', 'Satish Dhawan Space Centre'], weights=[0.6, 0.2, 0.2])[0]
    elif category == 'Commercial':
        orbit = random.choices(['GEO', 'MEO', 'LEO'], weights=[0.6, 0.2, 0.2])[0]
        weight = random.randint(2000, 7000)
        rocket = random.choice(['Falcon 9', 'Ariane 5', 'Atlas V'])
        site = random.choices(['Kennedy Space Center', 'Guiana Space Centre'], weights=[0.5, 0.5])[0]
    else: 
        orbit = random.choices(['DeepSpace', 'LEO', 'MEO'], weights=[0.6, 0.2, 0.2])[0]
        weight = random.randint(100, 5000)
        rocket = random.choice(['Delta IV Heavy', 'Atlas V', 'Falcon 9', 'PSLV'])
        site = random.choice(launch_sites)
        
    # FUEL OPTIMUS calculation (synthetic relationship)
    orbit_cost_mult = {'LEO': 1.0, 'SSO': 1.1, 'MEO': 1.5, 'GEO': 2.5, 'DeepSpace': 4.0}[orbit]
    base_fuel = {'Falcon 9': 400, 'PSLV': 200, 'Atlas V': 300, 'Delta IV Heavy': 700, 'Electron': 10, 'Ariane 5': 480}[rocket]
    fuel_tons = base_fuel + (weight * 0.05 * orbit_cost_mult) + random.uniform(-10, 10)
    
    # LAUNCH WATCH success probability
    failure_chance = 0.02
    if category == 'Surveillance': failure_chance += 0.03
    if orbit == 'DeepSpace': failure_chance += 0.05
    if rocket == 'Electron': failure_chance += 0.04
    
    success = 0 if random.random() < failure_chance else 1

    data.append([rocket, weight, orbit, site, category, fuel_tons, success])

df = pd.DataFrame(data, columns=['Rocket_Name', 'Payload_Weight_kg', 'Orbit_Type', 'Launch_Site', 'Mission_Category', 'Fuel_Tons', 'Launch_Success'])
df.to_csv('space_missions.csv', index=False)
print(f"Generated space_missions.csv with {N} synthetic mission records.")
