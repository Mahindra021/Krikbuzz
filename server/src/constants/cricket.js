export const MATCH_ID_DEMO = 'demo';
export const TOTAL_OVERS = 20;
export const MAX_WICKETS = 10;
export const BALLS_PER_OVER = 6;
export const MAX_LEGAL_BALLS = TOTAL_OVERS * BALLS_PER_OVER;

export const PREDICTION_BUCKETS = ['0-5', '6-10', '11+'];

export const DELIVERY_WEIGHTS = [
  { type: 'dot', weight: 30 },
  { type: 'single', weight: 32 },
  { type: 'double', weight: 10 },
  { type: 'triple', weight: 1.5 },
  { type: 'four', weight: 11 },
  { type: 'six', weight: 5.5 },
  { type: 'wide', weight: 3.5 },
  { type: 'noball', weight: 1.5 },
  { type: 'wicket', weight: 5 },
];

export const DISMISSAL_TYPES = ['caught', 'bowled', 'lbw', 'caught behind', 'stumped'];

export const TEAM_FIXTURES = [
  {
    venue: 'Harbour Stadium, Mumbai',
    teams: {
      home: {
        name: 'Mumbai Mavericks',
        shortName: 'MMV',
        color: '#176B52',
        players: [
          { id: 'mmv-1', name: 'Aarav Kulkarni', role: 'BAT' },
          { id: 'mmv-2', name: 'Rohan Deshmukh', role: 'WK' },
          { id: 'mmv-3', name: 'Kabir Mehta', role: 'BAT' },
          { id: 'mmv-4', name: 'Siddharth Rao', role: 'BAT' },
          { id: 'mmv-5', name: 'Vivaan Joshi', role: 'ALL' },
          { id: 'mmv-6', name: 'Dev Patel', role: 'ALL' },
          { id: 'mmv-7', name: 'Pranav Nair', role: 'BOWL' },
          { id: 'mmv-8', name: 'Karan Verma', role: 'BOWL' },
          { id: 'mmv-9', name: 'Nikhil Menon', role: 'BOWL' },
          { id: 'mmv-10', name: 'Harsh Tiwari', role: 'BOWL' },
          { id: 'mmv-11', name: 'Ishan Bhatia', role: 'BOWL' },
        ],
      },
      away: {
        name: 'Bengaluru Strikers',
        shortName: 'BST',
        color: '#D69E35',
        players: [
          { id: 'bst-1', name: 'Vikram Hegde', role: 'BAT' },
          { id: 'bst-2', name: 'Aditya Shetty', role: 'BAT' },
          { id: 'bst-3', name: 'Arjun Gowda', role: 'WK' },
          { id: 'bst-4', name: 'Rahul Iyer', role: 'BAT' },
          { id: 'bst-5', name: 'Tejas Murthy', role: 'ALL' },
          { id: 'bst-6', name: 'Samarth Shenoy', role: 'ALL' },
          { id: 'bst-7', name: 'Deepak Kumar', role: 'BOWL' },
          { id: 'bst-8', name: 'Manish Reddy', role: 'BOWL' },
          { id: 'bst-9', name: 'Varun Krishnan', role: 'BOWL' },
          { id: 'bst-10', name: 'Ritesh Acharya', role: 'BOWL' },
          { id: 'bst-11', name: 'Anirudh Das', role: 'BOWL' },
        ],
      },
    },
  },
  {
    venue: 'Green Park Oval, Jaipur',
    teams: {
      home: {
        name: 'Jaipur Royals XI',
        shortName: 'JRX',
        color: '#104B3C',
        players: [
          { id: 'jrx-1', name: 'Yash Rathore', role: 'BAT' },
          { id: 'jrx-2', name: 'Kunal Sharma', role: 'WK' },
          { id: 'jrx-3', name: 'Ankit Choudhary', role: 'BAT' },
          { id: 'jrx-4', name: 'Raghav Saxena', role: 'BAT' },
          { id: 'jrx-5', name: 'Mohit Agarwal', role: 'ALL' },
          { id: 'jrx-6', name: 'Tanmay Jain', role: 'ALL' },
          { id: 'jrx-7', name: 'Saurabh Mishra', role: 'BOWL' },
          { id: 'jrx-8', name: 'Piyush Tomar', role: 'BOWL' },
          { id: 'jrx-9', name: 'Gaurav Saini', role: 'BOWL' },
          { id: 'jrx-10', name: 'Lakshya Chauhan', role: 'BOWL' },
          { id: 'jrx-11', name: 'Tarun Yadav', role: 'BOWL' },
        ],
      },
      away: {
        name: 'Chennai Mariners',
        shortName: 'CMN',
        color: '#C87D20',
        players: [
          { id: 'cmn-1', name: 'Karthik Subramanian', role: 'BAT' },
          { id: 'cmn-2', name: 'Surya Narayanan', role: 'BAT' },
          { id: 'cmn-3', name: 'Dinesh Balaji', role: 'WK' },
          { id: 'cmn-4', name: 'Aravind Natarajan', role: 'BAT' },
          { id: 'cmn-5', name: 'Ashwin Prakash', role: 'ALL' },
          { id: 'cmn-6', name: 'Vijay Raghavan', role: 'ALL' },
          { id: 'cmn-7', name: 'Harish Sundaram', role: 'BOWL' },
          { id: 'cmn-8', name: 'Balu Chandran', role: 'BOWL' },
          { id: 'cmn-9', name: 'Santhosh Kumar', role: 'BOWL' },
          { id: 'cmn-10', name: 'Pradeep Venkat', role: 'BOWL' },
          { id: 'cmn-11', name: 'Naveen Raj', role: 'BOWL' },
        ],
      },
    },
  },
];
