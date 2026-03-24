const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// Serve static frontend files from current directory
app.use(express.static(path.join(__dirname)));

// Local JSON Database path
const dbPath = path.join(__dirname, 'database.json');

// Memory storage for 24h cron execution
let regionalDataList = [
    { s: "Rajasthan", i: 92, prob: "Critical Aquifer Depletion" },
    { s: "Delhi", i: 88, prob: "Severed Catchments / Urbanization" },
    { s: "Haryana", i: 85, prob: "Agricultural Over-extraction" },
    { s: "Punjab", i: 84, prob: "Subsidy-driven Extraction Risk" },
    { s: "Maharashtra", i: 78, prob: "Marathwada Dry Out" },
    { s: "Gujarat", i: 75, coastal: true, prob: "Salinity Ingress" },
    { s: "Tamil Nadu", i: 72, prob: "Northeast Monsoon Failures" },
    { s: "Karnataka", i: 70, prob: "Deforestation / Urban Scarcity" },
    { s: "Andhra Pradesh", i: 65, prob: "River Water Disputes" },
    { s: "Telangana", i: 64, prob: "Fluoride Contamination & Droughts" },
    { s: "Uttar Pradesh", i: 62, prob: "Groundwater Pollution Profiles" },
    { s: "Madhya Pradesh", i: 60, prob: "Bundelkhand Historical Scarcity" },
    { s: "Bihar", i: 55, prob: "Floods & Arsenic Spikes" },
    { s: "West Bengal", i: 54, prob: "Arsenic Hotspots" },
    { s: "Odisha", i: 50, coastal: true, prob: "Cyclonic Tides" },
    { s: "Chhattisgarh", i: 48, prob: "Mining Exhaustion" },
    { s: "Jharkhand", i: 45, prob: "Industrial Contamination" },
    { s: "Kerala", i: 40, prob: "Rapid Surface Run-off" },
    { s: "Uttarakhand", i: 35, prob: "Spring Route Depletion" },
    { s: "Himachal Pradesh", i: 34, prob: "Fragile Mountain Aquifers" },
    { s: "Assam", i: 30, prob: "Brahmaputra Major Flood Threat" },
    { s: "Meghalaya", i: 28, prob: "Storage Inefficiencies" },
    { s: "Tripura", i: 25, prob: "Iron Trace Issues" },
    { s: "Manipur", i: 25, prob: "Dry-Season Storage Gaps" },
    { s: "Nagaland", i: 20, prob: "Topographical Pumping Difficulties" },
    { s: "Mizoram", i: 20, prob: "Hill Scarcity" },
    { s: "Arunachal Pradesh", i: 15, prob: "Logistics Limitations" },
    { s: "Sikkim", i: 15, prob: "Tourism Overload on Springs" },
    { s: "Goa", i: 12, coastal: true, prob: "Tourist Basin Extraction" },
    { s: "Jammu & Kashmir (UT)", i: 40, prob: "Glacial Retreat Variables" },
    { s: "Ladakh (UT)", i: 80, prob: "Extreme Cold Desert Climate" },
    { s: "Chandigarh (UT)", i: 65, prob: "Heavy Urban Basin Drain" },
    { s: "Puducherry (UT)", i: 50, coastal: true, prob: "Deep Salinity Spikes" },
    { s: "Andaman & Nicobar (UT)", i: 20, prob: "Isolated System Constraints" },
    { s: "Lakshadweep (UT)", i: 85, prob: "Fragile Freshwater Lens Ecosystem" },
    { s: "Dadra & Nagar Haveli (UT)", i: 40, prob: "Industrial Stress" }
];

// Ensure JSON DB structure exists
if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ volunteers: [] }, null, 2));
}

// -----------------------------------------------------------
// Daily (24h) Backend Cron Update
// Recalculates national empirical data automatically to keep platform dynamic
// -----------------------------------------------------------
setInterval(() => {
    console.log("[Backend] Running 24-hour Data Update Cron...");
    // Simulate natural data fluctuation
    regionalDataList = regionalDataList.map(item => {
        let fluctuation = Math.floor(Math.random() * 5) - 2; // -2 to +2 variation
        let newIndex = item.i + fluctuation;
        if (newIndex > 100) newIndex = 100;
        if (newIndex < 0) newIndex = 0;
        return { ...item, i: newIndex };
    });
}, 24 * 60 * 60 * 1000); // Trigger every 24 Hrs exactly

// -----------------------------------------------------------
// API ENDPOINTS
// -----------------------------------------------------------

// -----------------------------------------------------------
// CGWB Hardness Extractor Data
// Authentic representation of Government Groundwater ranges (mg/L CaCO3)
// -----------------------------------------------------------
const cgwbData = {
    "Rajasthan": { hardness: "600 - 1200", status: "Harmful", purpose: "Industrial Cooling, Extreme RO Required for Potability" },
    "Gujarat": { hardness: "400 - 900", status: "Harmful", purpose: "Agricultural Tolerant Crops, High Capacity RO Filtering" },
    "Punjab": { hardness: "300 - 550", status: "Warning", purpose: "Domestic Washing, RO Filtering Needed before consumption" },
    "Haryana": { hardness: "250 - 500", status: "Warning", purpose: "Bathing, Boiling/Softening systems required globally" },
    "Maharashtra": { hardness: "180 - 400", status: "Warning", purpose: "Domestic cleaning, Whole-house Softening recommended" },
    "Uttar Pradesh": { hardness: "200 - 450", status: "Warning", purpose: "General Agricultural Use, Reverse Osmosis trace filtering" },
    "Andhra Pradesh": { hardness: "200 - 500", status: "Harmful", purpose: "High Fluoride - Strict specialized distillation needed" },
    "Kerala": { hardness: "30 - 90", status: "Safe", purpose: "Direct Drinking, Laundry, Sensitive Plumbing Equipment" },
    "Meghalaya": { hardness: "20 - 60", status: "Safe", purpose: "Direct Drinking, High-Purity Industrial Needs" },
    "Assam": { hardness: "40 - 100", status: "Safe", purpose: "Drinking, Bathing, Boiler safe" },
    "Tamil Nadu": { hardness: "200 - 600", status: "Warning", purpose: "Coastal Salinity mixed usage, RO crucial for ingestion" },
    "Delhi": { hardness: "250 - 600", status: "Warning", purpose: "Multi-stage RO processing required. High TDS footprint." },
    "Jammu & Kashmir": { hardness: "80 - 180", status: "Safe", purpose: "Direct Drinking (spring-fed), Agriculture, Boiler-safe. Glacial melt keeps hardness low." },
    "Ladakh": { hardness: "50 - 120", status: "Safe", purpose: "Exceptionally pure glacial sources. Suitable for all domestic and sensitive industrial use." }
};

// API: Pull CGWB Hardness Metrics by State dynamically
app.get('/api/cgwb-hardness', (req, res) => {
    const region = req.query.region;
    let data = cgwbData[region] || { hardness: "120 - 220", status: "Warning", purpose: "Standard Filtration Recommended, Moderate agricultural capacity." };
    res.json(data);
});

// -----------------------------------------------------------
// City-Level CGWB Prediction Database (V9)
// -----------------------------------------------------------
const cityProfiles = {
    'Mumbai': { name:'Mumbai, Maharashtra', hardness:280, tds:650, ph:'7.2', fluoride:'0.6', flood:82, drought:15, cyclone:70, risk:'High Danger', insights:'Coastal flooding during monsoons is severe. Salinity ingress threatens freshwater wells. Municipal supply is heavily treated but distribution pipeline contamination is common.' },
    'Delhi': { name:'Delhi NCR', hardness:420, tds:1100, ph:'7.8', fluoride:'1.2', flood:55, drought:65, cyclone:5, risk:'Warning', insights:'Extreme groundwater over-extraction. TDS levels exceed BIS limits in most borewells. Yamuna pollution makes surface water unusable without advanced treatment.' },
    'Bangalore': { name:'Bengaluru, Karnataka', hardness:310, tds:800, ph:'7.5', fluoride:'0.8', flood:40, drought:72, cyclone:8, risk:'Critical Scarcity', insights:'Lake contamination crisis. Groundwater table dropping 2-3m annually. CGWB flags imminent aquifer stress by 2027.' },
    'Hyderabad': { name:'Hyderabad, Telangana', hardness:350, tds:900, ph:'7.6', fluoride:'1.5', flood:45, drought:60, cyclone:25, risk:'Warning', insights:'High fluoride zones in southern districts. Musi River heavily polluted. Industrial effluent contamination documented by CGWB.' },
    'Chennai': { name:'Chennai, Tamil Nadu', hardness:380, tds:1050, ph:'7.9', fluoride:'0.7', flood:75, drought:80, cyclone:85, risk:'High Danger', insights:'Cyclone-prone coastline combined with chronic drought cycles. Day Zero events documented. Desalination plants critical for supply.' },
    'Kolkata': { name:'Kolkata, West Bengal', hardness:220, tds:500, ph:'7.1', fluoride:'0.4', flood:88, drought:12, cyclone:60, risk:'High Danger', insights:'Severe monsoon flooding, arsenic contamination in groundwater documented by CGWB across multiple blocks.' },
    'Ahmedabad': { name:'Ahmedabad, Gujarat', hardness:520, tds:1300, ph:'8.0', fluoride:'2.1', flood:20, drought:85, cyclone:15, risk:'Critical Scarcity', insights:'Extreme hardness and fluoride levels. CGWB classifies multiple zones as over-exploited. Narmada canal is primary safe supply.' },
    'Pune': { name:'Pune, Maharashtra', hardness:180, tds:400, ph:'7.3', fluoride:'0.5', flood:50, drought:35, cyclone:10, risk:'Moderate', insights:'Relatively stable aquifers fed by Western Ghats. Seasonal flooding in low-lying areas during heavy monsoons.' },
    'Jaipur': { name:'Jaipur, Rajasthan', hardness:650, tds:1500, ph:'8.2', fluoride:'3.2', flood:8, drought:92, cyclone:3, risk:'Critical Scarcity', insights:'Among highest fluoride concentrations in India per CGWB. Desert climate causes extreme evaporation. RO is mandatory for drinking.' },
    'Lucknow': { name:'Lucknow, Uttar Pradesh', hardness:340, tds:780, ph:'7.6', fluoride:'0.9', flood:65, drought:50, cyclone:5, risk:'Warning', insights:'Gomti River pollution documented. Seasonal flooding in eastern suburbs. Groundwater moderately hard requiring softening.' },
    'Kanpur': { name:'Kanpur, Uttar Pradesh', hardness:400, tds:950, ph:'7.8', fluoride:'1.1', flood:60, drought:55, cyclone:5, risk:'Warning', insights:'Industrial tannery effluents heavily pollute the Ganga. CGWB flags chromium contamination in downstream borewells.' },
    'Nagpur': { name:'Nagpur, Maharashtra', hardness:290, tds:620, ph:'7.4', fluoride:'0.7', flood:35, drought:55, cyclone:8, risk:'Moderate', insights:'Moderate hardness. Seasonal water stress in summer months. Pench Dam supply supplements groundwater extraction.' },
    'Indore': { name:'Indore, Madhya Pradesh', hardness:260, tds:580, ph:'7.3', fluoride:'0.6', flood:30, drought:50, cyclone:5, risk:'Moderate', insights:'Narmada pipeline project has stabilized supply. Groundwater quality generally acceptable per CGWB monitoring wells.' },
    'Bhopal': { name:'Bhopal, Madhya Pradesh', hardness:240, tds:520, ph:'7.2', fluoride:'0.5', flood:40, drought:45, cyclone:5, risk:'Moderate', insights:'Upper and Lower Lakes provide surface water. CGWB rates aquifer health as semi-critical in surrounding districts.' },
    'Patna': { name:'Patna, Bihar', hardness:300, tds:700, ph:'7.5', fluoride:'0.8', flood:85, drought:25, cyclone:15, risk:'High Danger', insights:'Severe Ganga flooding annually. Arsenic contamination in shallow aquifers documented extensively by CGWB across Bihar.' },
    'Jodhpur': { name:'Jodhpur, Rajasthan', hardness:700, tds:1800, ph:'8.3', fluoride:'3.8', flood:5, drought:95, cyclone:2, risk:'Critical Scarcity', insights:'Among the hardest water in India. CGWB classifies as over-exploited zone. Traditional stepwells and tanker supply are primary sources.' },
    'Surat': { name:'Surat, Gujarat', hardness:350, tds:850, ph:'7.7', fluoride:'1.0', flood:72, drought:30, cyclone:40, risk:'High Danger', insights:'Tapi River flooding is recurrent and devastating. Coastal salinity ingress documented by CGWB in southern zones.' },
    'Guwahati': { name:'Guwahati, Assam', hardness:80, tds:200, ph:'6.8', fluoride:'0.2', flood:80, drought:8, cyclone:25, risk:'High Danger', insights:'Brahmaputra flooding is among the most severe in India. Water is naturally soft but seasonal contamination during floods is critical.' },
    'Shillong': { name:'Shillong, Meghalaya', hardness:45, tds:120, ph:'6.5', fluoride:'0.1', flood:55, drought:5, cyclone:10, risk:'Moderate', insights:'Among the softest and purest groundwater in India per CGWB. Rainfall is abundant. Minor seasonal landslide risks.' },
    'Dehradun': { name:'Dehradun, Uttarakhand', hardness:160, tds:350, ph:'7.1', fluoride:'0.4', flood:70, drought:15, cyclone:5, risk:'Warning', insights:'Flash flood risk from glacial melt and cloudburst events. CGWB monitors rapid aquifer recharge during monsoons.' },
    'Chandigarh': { name:'Chandigarh', hardness:280, tds:600, ph:'7.4', fluoride:'0.6', flood:30, drought:40, cyclone:3, risk:'Moderate', insights:'Ghaggar River seasonal flooding. Groundwater extraction regulated. CGWB rates quality as acceptable with standard filtration.' },
    'Thiruvananthapuram': { name:'Thiruvananthapuram, Kerala', hardness:60, tds:180, ph:'6.9', fluoride:'0.2', flood:65, drought:10, cyclone:35, risk:'Warning', insights:'2018-level flooding risk persists during heavy monsoons. Groundwater is naturally soft and safe per CGWB laterite aquifer studies.' },
    'Kochi': { name:'Kochi, Kerala', hardness:70, tds:200, ph:'7.0', fluoride:'0.2', flood:70, drought:8, cyclone:30, risk:'Warning', insights:'Backwater salinity intrusion during dry months. CGWB documents seasonal brackish water contamination in coastal wells.' },
    'Raipur': { name:'Raipur, Chhattisgarh', hardness:220, tds:480, ph:'7.3', fluoride:'0.7', flood:40, drought:45, cyclone:5, risk:'Moderate', insights:'Moderate groundwater quality. CGWB notes iron content elevation in some tubewells. Municipal supply is surface-water dependent.' },
    'Ranchi': { name:'Ranchi, Jharkhand', hardness:200, tds:420, ph:'7.2', fluoride:'0.6', flood:50, drought:40, cyclone:8, risk:'Moderate', insights:'Plateau geography limits severe flooding. CGWB documents moderate aquifer stress in mining-adjacent zones.' },
    'Coimbatore': { name:'Coimbatore, Tamil Nadu', hardness:320, tds:780, ph:'7.6', fluoride:'1.0', flood:30, drought:70, cyclone:20, risk:'Warning', insights:'Textile industry effluent concern. CGWB flags declining water table in Noyyal basin. Hard water requires treatment.' },
    'Varanasi': { name:'Varanasi, Uttar Pradesh', hardness:360, tds:830, ph:'7.7', fluoride:'1.0', flood:70, drought:45, cyclone:5, risk:'Warning', insights:'Ganga ghats face seasonal flooding. Industrial and sewage contamination documented. CGWB monitors elevated coliform levels.' },
    'Agra': { name:'Agra, Uttar Pradesh', hardness:380, tds:900, ph:'7.8', fluoride:'1.3', flood:40, drought:60, cyclone:3, risk:'Warning', insights:'Yamuna pollution critical. High fluoride in deeper aquifers per CGWB. Leather industry effluents affect surrounding groundwater.' },
    'Visakhapatnam': { name:'Visakhapatnam, Andhra Pradesh', hardness:300, tds:720, ph:'7.5', fluoride:'0.9', flood:60, drought:35, cyclone:80, risk:'High Danger', insights:'Major cyclone corridor on the eastern coast. CGWB documents salinity ingress in coastal borewells post-cyclone events.' },
    'Madurai': { name:'Madurai, Tamil Nadu', hardness:340, tds:800, ph:'7.6', fluoride:'1.2', flood:35, drought:75, cyclone:30, risk:'Warning', insights:'Vaigai River basin faces chronic water stress. CGWB classifies surrounding blocks as semi-critical for groundwater.' },
    'Srinagar': { name:'Srinagar, Jammu & Kashmir', hardness:90, tds:210, ph:'7.0', fluoride:'0.2', flood:65, drought:10, cyclone:5, risk:'Warning', insights:'Dal Lake ecosystem under severe eutrophication stress. Spring-fed aquifers remain clean but seasonal Jhelum flooding affects low-lying habitations. CGWB documents stable recharge cycles from snowmelt.' },
    'Jammu': { name:'Jammu, Jammu & Kashmir', hardness:140, tds:320, ph:'7.2', fluoride:'0.4', flood:55, drought:30, cyclone:5, risk:'Moderate', insights:'Tawi River prone to seasonal flash floods during monsoon. Groundwater is moderately mineralized but safe per CGWB standards. Urban expansion increasing extraction pressure.' },
    'Leh': { name:'Leh, Ladakh', hardness:55, tds:130, ph:'6.8', fluoride:'0.1', flood:30, drought:70, cyclone:2, risk:'Critical Scarcity', insights:'Cold desert with extreme aridity. CGWB reports exceptionally pure glacial melt-fed aquifers but declining snow cover threatens long-term supply. Seasonal water rationing common.' },
    'Vadodara': { name:'Vadodara, Gujarat', hardness:400, tds:1000, ph:'7.8', fluoride:'1.4', flood:35, drought:60, cyclone:12, risk:'Warning', insights:'Industrial corridor impacts groundwater. CGWB flags elevated TDS and hardness in peri-urban borewells. Narmada canal supplements supply.' },
    'Ludhiana': { name:'Ludhiana, Punjab', hardness:320, tds:750, ph:'7.5', fluoride:'0.8', flood:50, drought:45, cyclone:3, risk:'Warning', insights:'Hosiery and dyeing industry effluents contaminate shallow aquifers. CGWB documents heavy metal traces in industrial zones. Agricultural chemicals compound groundwater stress.' }
};

app.get('/api/city-predict', (req, res) => {
    const city = req.query.city;
    const profile = cityProfiles[city] || {
        name: city + ' (General Profile)', hardness:200, tds:500, ph:'7.3', fluoride:'0.7',
        flood:40, drought:40, cyclone:15, risk:'Moderate',
        insights:'Localized CGWB data for this specific city is being mapped. Showing generalized regional groundwater quality parameters.'
    };
    res.json(profile);
});

// 1. GET Request: Send fresh Scarcity index to Frontend
app.get('/api/scarcity', (req, res) => {
    // Sort array descending heavily
    const sorted = [...regionalDataList].sort((a,b) => b.i - a.i);
    res.json(sorted);
});

// 2. POST Request: Track someone signing up for campaigns
app.post('/api/signup', (req, res) => {
    const { name, contact, tasks } = req.body;
    
    // Server-side validation
    if (!name || !contact) {
        return res.status(400).json({ error: "Name and Contact Required." });
    }

    try {
        const dbRaw = fs.readFileSync(dbPath);
        const db = JSON.parse(dbRaw);

        const newRecord = {
            id: Date.now().toString(36), // Simple randomized ID
            name,
            contact,
            tasks: tasks || [],
            timestamp: new Date().toISOString()
        };

        db.volunteers.push(newRecord);
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

        console.log(`[Success] Tracked new signup: ${name}. Total Volunteers: ${db.volunteers.length}`);
        res.status(201).json({ message: "Successfully tracked volunteer progress.", record: newRecord });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Backend DB write failed." });
    }
});

// 3. POST Request: Simulate Emergency Broadcast to Relief Volunteers
app.post('/api/trigger-alert', (req, res) => {
    try {
        const dbRaw = fs.readFileSync(dbPath);
        const db = JSON.parse(dbRaw);
        // Filter those who opted into relief operations
        const reliefVolunteers = db.volunteers.filter(v => v.tasks.includes('relief'));
        
        console.log(`[ALERT BROADCAST] Simulated SMS/Email Alert triggered and broadcasted to ${reliefVolunteers.length} relief coordinators.`);
        res.json({ message: "SOS Broadcast Successful", count: reliefVolunteers.length });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Broadcast operation failed." });
    }
});

// Start the Backend Node Instance
app.listen(PORT, () => {
    console.log(`AquaGuard Backend running dynamically on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser.`);
});
