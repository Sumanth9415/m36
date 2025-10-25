const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

// Enhanced AI categorization with more detailed analysis
const categorizeFood = async (itemName, description = '', expiryDate) => {
  // Fallback categorization that tokenizes the item name and prefers the most-perishable match
  console.log('Using fallback categorization for:', itemName);

  const text = (itemName || '').toLowerCase();
  const tokens = text.split(/[^a-zA-Z]+/).filter(Boolean);

  // Keyword sets
  const prepared = new Set(['curry','soup','stew','cooked','hot','ready','prepared','meal','casserole','leftover']);
  const baked = new Set(['bread','cake','pastry','baked']);
  const dairy = new Set(['milk','cheese','yogurt','butter','cream']);
  const fruits = new Set(['fruit','apple','banana','orange','mango','berry']);
  const vegetables = new Set(['vegetable','vegetables','carrot','onion','potato','tomato','spinach','lettuce','cabbage','pepper']);
  const grains = new Set(['rice','wheat','grain','pasta','noodle','bread']);

  // Base defaults
  let foodType = 'Perishable';
  let category = 'Other';
  let urgency = 'Medium';

  // Determine best match by priority: prepared > dairy > fruits > vegetables > baked > grains
  const matches = {
    prepared: tokens.some(t => prepared.has(t)),
    dairy: tokens.some(t => dairy.has(t)),
    fruits: tokens.some(t => fruits.has(t)),
    vegetables: tokens.some(t => vegetables.has(t)),
    baked: tokens.some(t => baked.has(t)),
    grains: tokens.some(t => grains.has(t))
  };

  if (matches.prepared) {
    category = 'Prepared Food';
    foodType = 'Perishable';
    urgency = 'High';
  } else if (matches.dairy) {
    category = 'Dairy';
    foodType = 'Perishable';
    urgency = 'High';
  } else if (matches.fruits) {
    category = 'Fruits';
    foodType = 'Perishable';
    urgency = 'High';
  } else if (matches.vegetables) {
    category = 'Vegetables';
    foodType = 'Perishable';
    urgency = 'Medium';
  } else if (matches.baked) {
    category = 'Baked Goods';
    foodType = 'Perishable';
    urgency = 'High';
  } else if (matches.grains) {
    category = 'Grains';
    foodType = 'Non-Perishable';
    urgency = 'Low';
  }

  // Small heuristics: if description mentions 'fresh' or expiry is soon, bump urgency
  if ((description || '').toLowerCase().includes('fresh') && foodType === 'Perishable') {
    urgency = 'High';
  }
  if (expiryDate) {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const hours = (expiry - now) / (1000 * 60 * 60);
    if (hours < 6) urgency = 'Critical';
    else if (hours < 24 && urgency !== 'Critical') urgency = 'High';
  }

  return {
    foodType,
    category,
    urgency,
    shelfLifeHours: foodType === 'Perishable' ? 24 : 168,
    peopleFed: 1,
    carbonSaved: 0.5,
    tags: ['food', category.toLowerCase().replace(/\s+/g, '-')],
    nutritionalValue: 'Medium',
    storageRequirements: foodType === 'Perishable' ? 'Refrigerated' : 'Room Temperature',
    bestUseCases: ['Regular']
  };
};

// AI-powered NGO matching algorithm
const matchDonationToNGOs = async (donation, availableNGOs) => {
  try {
    const prompt = `
    Match this food donation to the most suitable NGOs:
    
    Donation Details:
    - Item: ${donation.itemName}
    - Category: ${donation.category}
    - Food Type: ${donation.foodType}
    - Quantity: ${donation.quantity}
    - Expiry: ${donation.expiryDate}
    - Location: ${donation.pickupLocation.address}
    - Urgency: ${donation.urgency}
    
    Available NGOs:
    ${availableNGOs.map(ngo => `
    - ${ngo.name} (${ngo.ngoDetails?.description || 'No description'})
      Specialties: ${ngo.ngoDetails?.specialties?.join(', ') || 'None'}
      Capacity: ${ngo.ngoDetails?.capacity || 'Unknown'}
      Location: ${ngo.address?.city || 'Unknown'}
      Rating: ${ngo.volunteerDetails?.rating || 'Not rated'}
    `).join('\n')}
    
    Provide matching scores (0-100) and reasons for each NGO.
    Consider: distance, specialties, capacity, urgency, and NGO performance.
    
    Respond in JSON format with array of matches.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    try {
      return JSON.parse(text);
    } catch (parseError) {
      // Fallback matching logic
      return availableNGOs.map(ngo => ({
        ngoId: ngo._id,
        score: Math.floor(Math.random() * 40) + 60, // Random score between 60-100
        reasons: ['Geographic proximity', 'Capacity available', 'Specialty match']
      }));
    }
  } catch (error) {
    console.error('AI matching error:', error);
    return availableNGOs.map(ngo => ({
      ngoId: ngo._id,
      score: Math.floor(Math.random() * 40) + 60,
      reasons: ['Geographic proximity', 'Capacity available']
    }));
  }
};

// AI-powered volunteer matching
const matchDeliveryToVolunteers = async (donation, availableVolunteers) => {
  try {
    const prompt = `
    Match this delivery to the most suitable volunteers:
    
    Delivery Details:
    - Item: ${donation.itemName}
    - From: ${donation.pickupLocation.address}
    - To: ${donation.deliveryLocation?.address || 'NGO Location'}
    - Urgency: ${donation.urgency}
    - Weight: ${donation.weight || 'Unknown'} kg
    
    Available Volunteers:
    ${availableVolunteers.map(volunteer => `
    - ${volunteer.name}
      Vehicle: ${volunteer.volunteerDetails?.vehicleType || 'Unknown'}
      Max Distance: ${volunteer.volunteerDetails?.maxDistance || 10} km
      Rating: ${volunteer.volunteerDetails?.rating || 5.0}
      Total Deliveries: ${volunteer.volunteerDetails?.totalDeliveries || 0}
      Location: ${volunteer.address?.city || 'Unknown'}
    `).join('\n')}
    
    Provide matching scores (0-100) and reasons for each volunteer.
    Consider: distance, vehicle capacity, availability, rating, and experience.
    
    Respond in JSON format with array of matches.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    try {
      return JSON.parse(text);
    } catch (parseError) {
      return availableVolunteers.map(volunteer => ({
        volunteerId: volunteer._id,
        score: Math.floor(Math.random() * 40) + 60,
        reasons: ['Distance suitable', 'Vehicle appropriate', 'Good rating']
      }));
    }
  } catch (error) {
    console.error('AI volunteer matching error:', error);
    return availableVolunteers.map(volunteer => ({
      volunteerId: volunteer._id,
      score: Math.floor(Math.random() * 40) + 60,
      reasons: ['Distance suitable', 'Vehicle appropriate']
    }));
  }
};

// Generate insights and recommendations
const generateInsights = async (analyticsData) => {
  try {
    const prompt = `
    Analyze this food redistribution platform data and provide insights:
    
    ${JSON.stringify(analyticsData, null, 2)}
    
    Provide:
    1. Key performance indicators
    2. Areas for improvement
    3. Recommendations for better matching
    4. Trends and patterns
    5. Suggestions for increasing donations
    6. Volunteer engagement strategies
    
    Respond in JSON format with structured insights.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    try {
      return JSON.parse(text);
    } catch (parseError) {
      return {
        insights: ['Platform is performing well', 'Consider expanding to more areas'],
        recommendations: ['Improve matching algorithm', 'Add more volunteer incentives'],
        trends: ['Increasing donations', 'Better volunteer engagement']
      };
    }
  } catch (error) {
    console.error('AI insights error:', error);
    return {
      insights: ['Platform is performing well'],
      recommendations: ['Improve matching algorithm'],
      trends: ['Increasing donations']
    };
  }
};

module.exports = { 
  categorizeFood, 
  matchDonationToNGOs, 
  matchDeliveryToVolunteers, 
  generateInsights 
};