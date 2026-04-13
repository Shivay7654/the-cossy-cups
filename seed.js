// ============================================
// Seed Script — Populate Firestore with sample menu items
// ============================================
// Run: node utils/seed.js

require('dotenv').config();
const ProductService = require('../services/productService');

const sampleProducts = [
  // ── Drinks ──
  {
    name: 'Classic Cappuccino',
    description: 'Rich espresso with steamed milk and a thick layer of velvety foam',
    category: 'drinks',
    price: 180,
    currentStock: 150,
    unitsSold: 342,
    minStockThreshold: 20,
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Iced Caramel Latte',
    description: 'Smooth cold brew with caramel drizzle and ice',
    category: 'drinks',
    price: 220,
    currentStock: 120,
    unitsSold: 285,
    minStockThreshold: 15,
    expiryDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Masala Chai',
    description: 'Traditional Indian spiced tea with cardamom, ginger, and cinnamon',
    category: 'drinks',
    price: 120,
    currentStock: 200,
    unitsSold: 450,
    minStockThreshold: 30,
    expiryDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Hot Chocolate',
    description: 'Belgian dark chocolate melted into steamed milk with whipped cream',
    category: 'drinks',
    price: 200,
    currentStock: 80,
    unitsSold: 178,
    minStockThreshold: 15,
    expiryDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Mango Smoothie',
    description: 'Fresh Alphonso mango blended with yogurt and a hint of honey',
    category: 'drinks',
    price: 190,
    currentStock: 60,
    unitsSold: 210,
    minStockThreshold: 10,
    expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Espresso Shot',
    description: 'Double shot of premium Arabica espresso',
    category: 'drinks',
    price: 130,
    currentStock: 180,
    unitsSold: 520,
    minStockThreshold: 25,
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  // ── Food ──
  {
    name: 'Paneer Tikka Sandwich',
    description: 'Grilled paneer with mint chutney, lettuce, and tomato on sourdough',
    category: 'food',
    price: 280,
    currentStock: 45,
    unitsSold: 156,
    minStockThreshold: 10,
    expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Classic Veg Burger',
    description: 'Crispy aloo tikki patty with cheese, pickles, and special sauce',
    category: 'food',
    price: 250,
    currentStock: 35,
    unitsSold: 198,
    minStockThreshold: 8,
    expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Margherita Pizza (Personal)',
    description: 'Hand-tossed thin crust with fresh mozzarella, basil, and tomato sauce',
    category: 'food',
    price: 320,
    currentStock: 25,
    unitsSold: 134,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Chicken Club Wrap',
    description: 'Grilled chicken strips with ranch dressing and crunchy vegetables',
    category: 'food',
    price: 300,
    currentStock: 30,
    unitsSold: 167,
    minStockThreshold: 8,
    expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Loaded Nachos',
    description: 'Tortilla chips with melted cheese, jalapeños, salsa, and sour cream',
    category: 'food',
    price: 240,
    currentStock: 50,
    unitsSold: 89,
    minStockThreshold: 10,
    expiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'French Fries',
    description: 'Crispy golden fries seasoned with herbs and served with ketchup',
    category: 'food',
    price: 150,
    currentStock: 100,
    unitsSold: 380,
    minStockThreshold: 20,
    expiryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  // ── Desserts ──
  {
    name: 'Chocolate Lava Cake',
    description: 'Warm molten chocolate cake with vanilla ice cream',
    category: 'desserts',
    price: 280,
    currentStock: 20,
    unitsSold: 245,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'New York Cheesecake',
    description: 'Creamy baked cheesecake with berry compote',
    category: 'desserts',
    price: 260,
    currentStock: 15,
    unitsSold: 178,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Tiramisu',
    description: 'Classic Italian dessert with mascarpone, espresso-soaked ladyfingers',
    category: 'desserts',
    price: 300,
    currentStock: 12,
    unitsSold: 156,
    minStockThreshold: 3,
    expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Gulab Jamun (2 pcs)',
    description: 'Soft milk dumplings soaked in rose-cardamom syrup',
    category: 'desserts',
    price: 140,
    currentStock: 40,
    unitsSold: 290,
    minStockThreshold: 10,
    expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  // ── Specials ──
  {
    name: 'Chef\'s Special Thali',
    description: 'Daily changing Indian thali with dal, sabzi, roti, rice, and dessert',
    category: 'specials',
    price: 350,
    currentStock: 20,
    unitsSold: 95,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Cosy Cup Special Shake',
    description: 'Our signature thick shake with Oreo, Nutella, and vanilla ice cream',
    category: 'specials',
    price: 290,
    currentStock: 8,
    unitsSold: 167,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Weekend Breakfast Combo',
    description: 'Eggs, toast, baked beans, sausage, and a cappuccino',
    category: 'specials',
    price: 420,
    currentStock: 15,
    unitsSold: 78,
    minStockThreshold: 3,
    expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    name: 'Truffle Pasta',
    description: 'Penne in creamy truffle oil sauce with mushrooms and parmesan',
    category: 'specials',
    price: 380,
    currentStock: 18,
    unitsSold: 112,
    minStockThreshold: 5,
    expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    isActive: true
  }
];

async function seed() {
  try {
    console.log('🔥 Connected to Firebase Firestore');

    // Clear existing products
    await ProductService.deleteMany({});
    console.log('Cleared existing products');

    // Insert sample products
    const products = await ProductService.insertMany(sampleProducts);
    console.log(`✅ Seeded ${products.length} products successfully!`);

    // Print summary
    const categories = {};
    products.forEach(p => {
      categories[p.category] = (categories[p.category] || 0) + 1;
    });
    console.log('\nCategory breakdown:');
    Object.entries(categories).forEach(([cat, count]) => {
      console.log(`   ${cat}: ${count} items`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
