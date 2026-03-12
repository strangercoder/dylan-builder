const dataSet = {};
let dataSetVersion = '';
const imageRoot = './';

dataSetVersion = "2026-03-11";
dataSet[dataSetVersion] = {};
dataSet[dataSetVersion].options = [
  {
    "name": "Filter by Type",
    "key": "type",
    "tooltip": "Filter by type.",
    "checked": false,
    "sub": [
      { "name": "Fruit", "key": "fruit" },
      { "name": "Veggie", "key": "veggie" }
    ]
  }
];
dataSet[dataSetVersion].characterData = [
  { "name": "Apple", "img": "", "quote": "A red fruit", "opts": { "type": ["fruit"] } },
  { "name": "Banana", "img": "", "quote": "A yellow fruit", "opts": { "type": ["fruit"] } },
  { "name": "Carrot", "img": "", "quote": "An orange veggie", "opts": { "type": ["veggie"] } },
  { "name": "Broccoli", "img": "", "quote": "A green veggie", "opts": { "type": ["veggie"] } },
  { "name": "Tomato", "img": "", "quote": "Fruit or veggie?", "opts": { "type": ["fruit", "veggie"] } },
  { "name": "Pear", "img": "", "quote": "A green fruit", "opts": { "type": ["fruit"] } },
  { "name": "Spinach", "img": "", "quote": "Leafy green", "opts": { "type": ["veggie"] } },
  { "name": "Mango", "img": "", "quote": "Tropical delight", "opts": { "type": ["fruit"] } }
];
