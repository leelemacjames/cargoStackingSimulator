import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, XCircle, Info } from 'lucide-react';

const StackingStabilitySimulator = () => {
  // Wood properties (realistic values)
  const woodTypes = {
    mahogany: { name: 'Mahogany', density: 700, color: '#8B4513', mu: 0.35 },
    pine: { name: 'Pine', density: 500, color: '#DEB887', mu: 0.28 },
    balsa: { name: 'Balsa', density: 150, color: '#F5DEB3', mu: 0.22 }
  };

  // Block dimensions (in meters)
  const blockSize = 0.10; // 10cm cube
  const blockVolume = Math.pow(blockSize, 3); // m³
  
  // Stack configuration: 3x3x3 = 27 blocks, arranged in 3 layers
  const [bottomLayer, setBottomLayer] = useState('pine');
  const [middleLayer, setMiddleLayer] = useState('mahogany');
  const [topLayer, setTopLayer] = useState('balsa');
  
  const [acceleration, setAcceleration] = useState(2.0);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentPage, setCurrentPage] = useState('simulator'); // 'simulator', 'questions', or 'code'
  const [studentAnswers, setStudentAnswers] = useState({
    slidingStrategy: '',
    tippingStrategy: '',
    bestConfig: ''
  });
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [codeAnswers, setCodeAnswers] = useState({
    q1: '',
    q2: '',
    q3: '',
    q4: ''
  });
  const [revealedCodeAnswers, setRevealedCodeAnswers] = useState({
    q1: false,
    q2: false,
    q3: false,
    q4: false
  });
  
  // Student information for teacher tracking
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  
  // Replace this with your Google Apps Script Web App URL
  const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxjYc1rZzB8AC7WgGdGHPlNDB7O76Za0yktg_OaHpuECOdR8VWnbvANExXV5K8OaH0/exec';
  
  const g = 9.81; // m/s²

  // Calculate masses for each layer (9 blocks per layer)
  const calculateMasses = () => {
    const blocksPerLayer = 9;
    const M_bot = woodTypes[bottomLayer].density * blockVolume * blocksPerLayer;
    const M_mid = woodTypes[middleLayer].density * blockVolume * blocksPerLayer;
    const M_top = woodTypes[topLayer].density * blockVolume * blocksPerLayer;
    return { M_bot, M_mid, M_top };
  };

  // Calculate normal forces
  const calculateNormalForces = () => {
    const { M_bot, M_mid, M_top } = calculateMasses();
    const N_A = M_top * g;
    const N_B = (M_top + M_mid) * g;
    const N_C = (M_top + M_mid + M_bot) * g;
    return { N_A, N_B, N_C };
  };

  // Calculate friction coefficients (with load dependence)
  const calculateMu = () => {
    const { N_A, N_B, N_C } = calculateNormalForces();
    
    // Base mu values from wood types
    const mu_base_A = woodTypes[topLayer].mu;
    const mu_base_B = woodTypes[middleLayer].mu;
    const mu_base_C = woodTypes[bottomLayer].mu;
    
    // Slight increase with normal force (realistic behavior)
    const mu_A = mu_base_A * (1 + 0.05 * Math.log(1 + N_A / 10));
    const mu_B = mu_base_B * (1 + 0.05 * Math.log(1 + N_B / 10));
    const mu_C = mu_base_C * (1 + 0.05 * Math.log(1 + N_C / 10));
    
    return { mu_A, mu_B, mu_C };
  };

  // Sliding analysis
  const checkSliding = () => {
    const { mu_A, mu_B, mu_C } = calculateMu();
    const mu_req = acceleration / g;
    
    const interface_A = { name: 'Top/Middle (A)', mu: mu_A, safe: mu_A >= mu_req };
    const interface_B = { name: 'Middle/Bottom (B)', mu: mu_B, safe: mu_B >= mu_req };
    const interface_C = { name: 'Bottom/Deck (C)', mu: mu_C, safe: mu_C >= mu_req };
    
    return { interfaces: [interface_A, interface_B, interface_C], mu_req };
  };

  // Tipping analysis
  const checkTipping = () => {
    const { M_bot, M_mid, M_top } = calculateMasses();
    
    // Heights of center of each layer (in meters)
    const z1 = blockSize / 2; // bottom layer COM
    const z2 = blockSize + blockSize / 2; // middle layer COM
    const z3 = 2 * blockSize + blockSize / 2; // top layer COM
    
    // Calculate overall COM height
    const z_COM = (M_bot * z1 + M_mid * z2 + M_top * z3) / (M_bot + M_mid + M_top);
    
    // Stack width (3 blocks wide)
    const stackWidth = 3 * blockSize;
    const b_half = stackWidth / 2;
    
    // Critical acceleration for tipping
    const a_crit = g * (b_half / z_COM);
    
    return { z_COM, a_crit, safe: acceleration < a_crit, b_half };
  };

  const analysis = {
    masses: calculateMasses(),
    normals: calculateNormalForces(),
    sliding: checkSliding(),
    tipping: checkTipping()
  };

  const questions = [
    {
      id: 1,
      question: "Why does the normal force increase at lower interfaces?",
      answer: "Each lower interface must support the cumulative weight of all layers above it. Interface C supports all three layers, while Interface A only supports the top layer.",
      concept: "Cumulative Weight"
    },
    {
      id: 2,
      question: "Which interface is most likely to fail by sliding?",
      answer: "The top interface (A) is most vulnerable because it has the lowest normal force, which typically means the lowest coefficient of friction (μ). Even though mass cancels in the sliding equation, μ often depends on the normal load.",
      concept: "Sliding Vulnerability"
    },
    {
      id: 3,
      question: "How does stacking order affect tipping stability?",
      answer: "Placing heavier blocks at the bottom lowers the center of mass (z_COM), which increases the critical tipping acceleration (a_crit). A lower COM makes the stack more stable against tipping.",
      concept: "Center of Mass"
    },
    {
      id: 4,
      question: "Why doesn't the mass cancel out in real-world sliding?",
      answer: "While mass algebraically cancels (m·a ≤ μ·m·g → a ≤ μ·g), the coefficient of friction μ itself often increases with normal force for real materials. This means heavier loads can actually provide better sliding resistance.",
      concept: "Load-Dependent Friction"
    },
    {
      id: 5,
      question: "What's the best stacking configuration?",
      answer: "Heaviest wood (mahogany) at bottom, lightest (balsa) at top. This minimizes z_COM for tipping stability and maximizes normal forces (and thus μ) at lower interfaces for sliding stability.",
      concept: "Optimal Design"
    }
  ];

  const getOverallStatus = () => {
    const slidingSafe = analysis.sliding.interfaces.every(i => i.safe);
    const tippingSafe = analysis.tipping.safe;
    
    if (slidingSafe && tippingSafe) return { status: 'safe', message: 'Stack is STABLE ✓', color: 'text-green-600' };
    if (!slidingSafe && !tippingSafe) return { status: 'danger', message: 'FAILURE: Both Sliding & Tipping!', color: 'text-red-600' };
    if (!slidingSafe) return { status: 'warning', message: 'FAILURE: Sliding Risk!', color: 'text-orange-600' };
    return { status: 'warning', message: 'FAILURE: Tipping Risk!', color: 'text-orange-600' };
  };

  const status = getOverallStatus();

  // Check if all layers use different woods
  const hasDuplicateWoods = () => {
    const layers = [topLayer, middleLayer, bottomLayer];
    return new Set(layers).size !== layers.length;
  };

  const handleLayerChange = (layer, value) => {
    if (layer === 'top') setTopLayer(value);
    if (layer === 'middle') setMiddleLayer(value);
    if (layer === 'bottom') setBottomLayer(value);
  };

  // Submit student work to Google Sheets
  const submitToGoogleSheets = async () => {
    if (!studentName.trim()) {
      alert('⚠️ Please enter your name before submitting.');
      return;
    }

    const submissionData = {
      timestamp: new Date().toISOString(),
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim() || 'Not provided',
      topLayer: topLayer,
      middleLayer: middleLayer,
      bottomLayer: bottomLayer,
      acceleration: acceleration,
      topLayerMass: analysis.masses.M_top.toFixed(3),
      middleLayerMass: analysis.masses.M_mid.toFixed(3),
      bottomLayerMass: analysis.masses.M_bot.toFixed(3),
      normalForceA: analysis.normals.N_A.toFixed(2),
      normalForceB: analysis.normals.N_B.toFixed(2),
      normalForceC: analysis.normals.N_C.toFixed(2),
      slidingStrategy: studentAnswers.slidingStrategy,
      tippingStrategy: studentAnswers.tippingStrategy,
      bestConfig: studentAnswers.bestConfig,
      codeQ1: codeAnswers.q1,
      codeQ2: codeAnswers.q2,
      codeQ3: codeAnswers.q3,
      codeQ4: codeAnswers.q4,
      finalResult: status.message,
      centerOfMass: analysis.tipping.z_COM.toFixed(4),
      criticalAcceleration: analysis.tipping.a_crit.toFixed(2)
    };

    try {
      // Submit to Google Sheets
      const response = await fetch(WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submissionData)
      });
      
      setHasSubmitted(true);
      alert('✅ Your answers have been submitted to your teacher successfully!');
    } catch (error) {
      console.error('Submission error:', error);
      alert('⚠️ Submission failed. Please download your answers and email them to your teacher.');
      downloadAnswersAsCSV(submissionData);
    }
  };

  // Fallback: Download answers as CSV
  const downloadAnswersAsCSV = (data = null) => {
    const submissionData = data || {
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      topLayer, middleLayer, bottomLayer,
      acceleration,
      ...studentAnswers,
      ...codeAnswers,
      finalResult: status.message
    };

    const csvContent = [
      ['Field', 'Value'],
      ...Object.entries(submissionData).map(([key, value]) => [key, value])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${studentName.trim() || 'student'}_stacking_lab_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    if (!data) {
      alert('📥 Your answers have been downloaded. Please submit this file to your teacher.');
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="bg-white rounded-xl shadow-2xl p-8">
        <h1 className="text-4xl font-bold text-center mb-2 text-indigo-900">
          🏗️ Cargo Stacking Stability Simulator
        </h1>
        <p className="text-center text-gray-600 mb-6">
          IB MYP Physics Criteria D.i: Engineering Design Challenge
        </p>

        {/* Student Information Section */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 mb-6 border-2 border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-blue-900">👤 Student Information</h3>
            {hasSubmitted && (
              <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                ✓ Submitted
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full p-2 border-2 border-gray-300 rounded focus:border-blue-500 focus:outline-none"
                disabled={hasSubmitted}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Your Email (optional)
              </label>
              <input
                type="email"
                placeholder="student@school.edu"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="w-full p-2 border-2 border-gray-300 rounded focus:border-blue-500 focus:outline-none"
                disabled={hasSubmitted}
              />
            </div>
          </div>
          {!studentName && (
            <p className="text-xs text-gray-600 mt-2 italic">
              💡 Enter your name to enable work submission to your teacher
            </p>
          )}
        </div>

        {/* Page Navigation */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setCurrentPage('simulator')}
            className={`flex-1 py-3 px-6 rounded-lg font-bold transition-colors ${
              currentPage === 'simulator'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            🔬 Simulator & Analysis
          </button>
          <button
            onClick={() => setCurrentPage('questions')}
            className={`flex-1 py-3 px-6 rounded-lg font-bold transition-colors ${
              currentPage === 'questions'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            💡 Learning Questions
          </button>
          <button
            onClick={() => setCurrentPage('code')}
            className={`flex-1 py-3 px-6 rounded-lg font-bold transition-colors ${
              currentPage === 'code'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            💻 Python Code
          </button>
        </div>

        {currentPage === 'simulator' ? (
          <div>

        {/* Visual Stack Representation with Dynamic Legend */}
        <div className="mb-8 bg-gray-100 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4 text-center">Your Stack (27 blocks: 3×3×3)</h2>
          <div className="flex justify-center items-start space-x-8">
            {/* Stack visualization */}
            <div className="flex flex-col items-center space-y-1">
              {[topLayer, middleLayer, bottomLayer].map((layer, idx) => (
                <div
                  key={idx}
                  className="w-32 h-20 rounded flex items-center justify-center text-white font-bold shadow-lg transition-all duration-300"
                  style={{ backgroundColor: woodTypes[layer].color }}
                >
                  {woodTypes[layer].name}
                  <br />
                  ({idx === 0 ? 'Top' : idx === 1 ? 'Middle' : 'Bottom'})
                </div>
              ))}
              <div className="w-40 h-4 bg-gray-700 rounded-b-lg"></div>
              <p className="text-sm text-gray-600 mt-2">Vehicle Deck</p>
            </div>

            {/* Dynamic Legend with Masses and Normal Forces */}
            <div className="bg-white rounded-lg p-4 shadow-md min-w-[280px]">
              <h3 className="font-bold text-center mb-3 text-indigo-900">Stack Properties</h3>
              
              {/* Layer Masses */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-600 mb-2">LAYER MASSES:</p>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Top (M<sub>top</sub>):</span>
                    <span className="font-mono font-bold text-sm">{(analysis.masses.M_top).toFixed(3)} kg</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Middle (M<sub>mid</sub>):</span>
                    <span className="font-mono font-bold text-sm">{(analysis.masses.M_mid).toFixed(3)} kg</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Bottom (M<sub>bot</sub>):</span>
                    <span className="font-mono font-bold text-sm">{(analysis.masses.M_bot).toFixed(3)} kg</span>
                  </div>
                </div>
              </div>

              {/* Normal Forces */}
              <div className="border-t pt-3">
                <p className="text-xs font-semibold text-gray-600 mb-2">NORMAL FORCES (Cumulative):</p>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Interface A:</span>
                    <span className="font-mono font-bold text-sm">{(analysis.normals.N_A).toFixed(2)} N</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Interface B:</span>
                    <span className="font-mono font-bold text-sm">{(analysis.normals.N_B).toFixed(2)} N</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Interface C:</span>
                    <span className="font-mono font-bold text-sm">{(analysis.normals.N_C).toFixed(2)} N</span>
                  </div>
                </div>
              </div>

              {/* Visual indicator */}
              <div className="mt-3 pt-3 border-t">
                <p className="text-xs text-gray-500 italic text-center">
                  Notice: N<sub>A</sub> &lt; N<sub>B</sub> &lt; N<sub>C</sub>
                </p>
              </div>
            </div>

            {/* Arrow showing acceleration */}
            <div className="flex flex-col items-center">
              <div className="text-2xl">→</div>
              <p className="text-sm font-bold text-red-600">Acceleration</p>
              <p className="text-lg font-bold">{acceleration.toFixed(1)} m/s²</p>
            </div>
          </div>
        </div>

        {/* Configuration Controls */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="bg-indigo-50 rounded-lg p-6">
            <h3 className="text-lg font-bold mb-4 text-indigo-900">Stack Configuration</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Top Layer (9 blocks)</label>
                <select
                  value={topLayer}
                  onChange={(e) => handleLayerChange('top', e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  {Object.entries(woodTypes).map(([key, wood]) => (
                    <option key={key} value={key}>
                      {wood.name} ({wood.density} kg/m³, μ={wood.mu})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Middle Layer (9 blocks)</label>
                <select
                  value={middleLayer}
                  onChange={(e) => handleLayerChange('middle', e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  {Object.entries(woodTypes).map(([key, wood]) => (
                    <option key={key} value={key}>
                      {wood.name} ({wood.density} kg/m³, μ={wood.mu})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Bottom Layer (9 blocks)</label>
                <select
                  value={bottomLayer}
                  onChange={(e) => handleLayerChange('bottom', e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  {Object.entries(woodTypes).map(([key, wood]) => (
                    <option key={key} value={key}>
                      {wood.name} ({wood.density} kg/m³, μ={wood.mu})
                    </option>
                  ))}
                </select>
              </div>

              {/* Validation Warning */}
              {hasDuplicateWoods() && (
                <div className="bg-red-100 border-l-4 border-red-500 p-3 rounded">
                  <div className="flex items-center">
                    <AlertCircle className="text-red-600 mr-2" size={20} />
                    <p className="text-sm font-bold text-red-800">
                      ⚠️ All wood layers need to be distinct!
                    </p>
                  </div>
                  <p className="text-xs text-red-700 mt-1 ml-7">
                    Please select a different wood type for each layer.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-red-50 rounded-lg p-6">
            <h3 className="text-lg font-bold mb-4 text-red-900">Vehicle Acceleration</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Lateral Acceleration: {acceleration.toFixed(1)} m/s²
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.1"
                  value={acceleration}
                  onChange={(e) => setAcceleration(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>Gentle turn</span>
                  <span>Emergency stop</span>
                </div>
              </div>

              <div className="bg-white rounded p-3 mt-4">
                <p className="text-sm text-gray-700">
                  <strong>Context:</strong> A sharp turn might be ~2 m/s², while emergency braking could reach 5 m/s²
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Analyze Button */}
        <button
          onClick={() => setShowAnalysis(true)}
          disabled={hasDuplicateWoods()}
          className={`w-full font-bold py-4 rounded-lg mb-6 text-xl transition-colors ${
            hasDuplicateWoods()
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          {hasDuplicateWoods() 
            ? '⚠️ Select Distinct Woods to Analyze' 
            : '🔬 Run Stability Analysis'}
        </button>

        {/* Analysis Results */}
        {showAnalysis && (
          <div className="space-y-6">
            {/* Overall Status */}
            <div className={`p-6 rounded-lg border-4 ${
              status.status === 'safe' ? 'bg-green-50 border-green-500' :
              status.status === 'warning' ? 'bg-orange-50 border-orange-500' :
              'bg-red-50 border-red-500'
            }`}>
              <h2 className={`text-2xl font-bold text-center ${status.color}`}>
                {status.message}
              </h2>
            </div>

            {/* Detailed Calculations */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">📊 Detailed Analysis</h3>
              
              {/* Masses */}
              <div className="mb-6">
                <h4 className="font-bold text-lg mb-2">1. Layer Masses</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Top Layer</p>
                    <p className="text-xl font-bold">{(analysis.masses.M_top).toFixed(3)} kg</p>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Middle Layer</p>
                    <p className="text-xl font-bold">{(analysis.masses.M_mid).toFixed(3)} kg</p>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Bottom Layer</p>
                    <p className="text-xl font-bold">{(analysis.masses.M_bot).toFixed(3)} kg</p>
                  </div>
                </div>
              </div>

              {/* Normal Forces */}
              <div className="mb-6">
                <h4 className="font-bold text-lg mb-2">2. Normal Forces (Cumulative Weight)</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Interface A (Top/Mid)</p>
                    <p className="text-xl font-bold">{(analysis.normals.N_A).toFixed(2)} N</p>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Interface B (Mid/Bot)</p>
                    <p className="text-xl font-bold">{(analysis.normals.N_B).toFixed(2)} N</p>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Interface C (Bot/Deck)</p>
                    <p className="text-xl font-bold">{(analysis.normals.N_C).toFixed(2)} N</p>
                  </div>
                </div>
              </div>

              {/* Sliding Check */}
              <div className="mb-6">
                <h4 className="font-bold text-lg mb-2">3. Sliding Stability Check</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Required μ = a/g = {acceleration.toFixed(2)}/{g.toFixed(2)} = {analysis.sliding.mu_req.toFixed(3)}
                </p>
                <div className="space-y-2">
                  {analysis.sliding.interfaces.map((iface, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded flex items-center justify-between ${
                        iface.safe ? 'bg-green-100' : 'bg-red-100'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        {iface.safe ? (
                          <CheckCircle className="text-green-600" />
                        ) : (
                          <XCircle className="text-red-600" />
                        )}
                        <div>
                          <p className="font-bold">{iface.name}</p>
                          <p className="text-sm">μ = {iface.mu.toFixed(3)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${iface.safe ? 'text-green-600' : 'text-red-600'}`}>
                          {iface.safe ? 'SAFE' : 'FAILURE'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {iface.safe ? 'μ ≥ μ_req' : 'μ < μ_req'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tipping Check */}
              <div className="mb-6">
                <h4 className="font-bold text-lg mb-2">4. Tipping Stability Check</h4>
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Center of Mass Height</p>
                    <p className="text-xl font-bold">{(analysis.tipping.z_COM * 100).toFixed(2)} cm</p>
                  </div>
                  <div className="bg-white p-3 rounded">
                    <p className="text-sm text-gray-600">Critical Acceleration</p>
                    <p className="text-xl font-bold">{analysis.tipping.a_crit.toFixed(2)} m/s²</p>
                  </div>
                </div>
                <div className={`p-4 rounded ${analysis.tipping.safe ? 'bg-green-100' : 'bg-red-100'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {analysis.tipping.safe ? (
                        <CheckCircle className="text-green-600" />
                      ) : (
                        <XCircle className="text-red-600" />
                      )}
                      <p className="font-bold">
                        {acceleration.toFixed(2)} m/s² {analysis.tipping.safe ? '<' : '≥'} {analysis.tipping.a_crit.toFixed(2)} m/s²
                      </p>
                    </div>
                    <p className={`font-bold ${analysis.tipping.safe ? 'text-green-600' : 'text-red-600'}`}>
                      {analysis.tipping.safe ? 'SAFE' : 'WILL TIP'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Section - Always Visible After Analysis */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 border-2 border-green-300">
              <h3 className="text-lg font-bold mb-3 flex items-center text-green-900">
                <CheckCircle className="mr-2" />
                Submit Your Work to Teacher
              </h3>
              <p className="text-sm text-gray-700 mb-4">
                After analyzing your stack configuration, submit your results to your teacher. 
                You can complete the design questions below first, or submit now and continue exploring.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={submitToGoogleSheets}
                  disabled={hasSubmitted || !studentName.trim()}
                  className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                    hasSubmitted
                      ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                      : !studentName.trim()
                      ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  {hasSubmitted ? '✓ Submitted Successfully' : studentName.trim() ? '📤 Submit to Teacher' : '⚠️ Enter Your Name First'}
                </button>
                <button
                  onClick={() => downloadAnswersAsCSV()}
                  disabled={!studentName.trim()}
                  className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                    !studentName.trim()
                      ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  💾 Download CSV Backup
                </button>
              </div>
              {hasSubmitted && (
                <div className="mt-3 p-3 bg-green-100 border border-green-400 rounded text-center">
                  <p className="text-sm font-bold text-green-800">
                    ✓ Your work has been submitted! You can continue exploring and resubmit if needed.
                  </p>
                </div>
              )}
              {!studentName.trim() && (
                <div className="mt-3 p-3 bg-yellow-100 border border-yellow-400 rounded text-center">
                  <p className="text-sm font-bold text-yellow-800">
                    ⚠️ Please enter your name at the top of the page to enable submission
                  </p>
                </div>
              )}
            </div>

            {/* Design Recommendations - Student Input Required */}
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded">
              <h3 className="text-lg font-bold mb-3 flex items-center">
                <AlertCircle className="mr-2" />
                Design Challenge: Your Recommendations
              </h3>
              
              {!showRecommendations ? (
                <div className="space-y-4">
                  <p className="text-sm mb-4">
                    Based on your analysis results above, answer these design questions:
                  </p>
                  
                  <div>
                    <label className="block text-sm font-bold mb-2">
                      1. What is the best strategy to prevent sliding at the top interface?
                    </label>
                    <textarea
                      value={studentAnswers.slidingStrategy}
                      onChange={(e) => setStudentAnswers({...studentAnswers, slidingStrategy: e.target.value})}
                      className="w-full p-3 border rounded-lg"
                      rows="3"
                      placeholder="Consider: Which interface has the lowest μ? How can you increase it?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold mb-2">
                      2. What is the best strategy to prevent tipping?
                    </label>
                    <textarea
                      value={studentAnswers.tippingStrategy}
                      onChange={(e) => setStudentAnswers({...studentAnswers, tippingStrategy: e.target.value})}
                      className="w-full p-3 border rounded-lg"
                      rows="3"
                      placeholder="Consider: What affects z_COM? How can you minimize it?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold mb-2">
                      3. What is the optimal stacking configuration (heavy, medium, light)?
                    </label>
                    <textarea
                      value={studentAnswers.bestConfig}
                      onChange={(e) => setStudentAnswers({...studentAnswers, bestConfig: e.target.value})}
                      className="w-full p-3 border rounded-lg"
                      rows="3"
                      placeholder="Consider: Which wood goes where? Does this satisfy both stability criteria?"
                    />
                  </div>

                  <button
                    onClick={() => setShowRecommendations(true)}
                    disabled={!studentAnswers.slidingStrategy || !studentAnswers.tippingStrategy || !studentAnswers.bestConfig}
                    className={`w-full py-3 rounded-lg font-bold transition-colors ${
                      studentAnswers.slidingStrategy && studentAnswers.tippingStrategy && studentAnswers.bestConfig
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {studentAnswers.slidingStrategy && studentAnswers.tippingStrategy && studentAnswers.bestConfig
                      ? '✓ Check My Answers'
                      : '⚠️ Complete All Questions First'}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-white rounded-lg p-4">
                    <h4 className="font-bold text-green-700 mb-2">✓ Expert Recommendations:</h4>
                    <ul className="space-y-3 text-sm">
                      <li className="border-l-4 border-green-500 pl-3">
                        <strong>For sliding stability:</strong> The top interface (A) is most vulnerable because it has the lowest normal force and typically the lowest μ. Solutions: (a) Use materials with naturally high μ at top layers, or (b) Add anti-slip mats between all layers to increase μ values across all interfaces.
                      </li>
                      <li className="border-l-4 border-blue-500 pl-3">
                        <strong>For tipping stability:</strong> Place heavier materials at the bottom to lower the center of mass (z_COM). Lower z_COM directly increases a_crit, making the stack more resistant to tipping.
                      </li>
                      <li className="border-l-4 border-indigo-500 pl-3">
                        <strong>Optimal configuration:</strong> Mahogany (heavy) at bottom, Pine (medium) in middle, Balsa (light) at top. This configuration: (1) Minimizes z_COM for maximum tipping resistance, (2) Maximizes normal forces at lower interfaces where they're most needed, (3) Follows the fundamental engineering principle: heavy base, light top.
                      </li>
                      <li className="border-l-4 border-purple-500 pl-3">
                        <strong>Additional measures:</strong> Use anti-slip mats (rubber, textured materials) between layers to increase μ values by 50-100%. This is especially critical for the top interface.
                      </li>
                    </ul>
                  </div>

                  <div className="bg-indigo-50 rounded-lg p-4">
                    <h4 className="font-bold text-indigo-900 mb-2">🎓 Compare Your Answers:</h4>
                    <p className="text-sm text-gray-700">
                      Review the expert recommendations above and compare them to your responses. 
                      Did you identify the key principles? Try adjusting your stack configuration 
                      to test different arrangements and see how they affect stability!
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setShowRecommendations(false);
                      setStudentAnswers({ slidingStrategy: '', tippingStrategy: '', bestConfig: '' });
                    }}
                    className="w-full py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-medium transition-colors"
                  >
                    Reset Answers
                  </button>
                  
                  {/* Teacher Submission Section */}
                  <div className="mt-4 pt-4 border-t">
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-300">
                      <h4 className="font-bold text-green-900 mb-2">📤 Submit Your Work</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        Ready to submit? Make sure you've completed all questions and reviewed the expert recommendations.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={submitToGoogleSheets}
                          disabled={hasSubmitted || !studentName.trim()}
                          className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                            hasSubmitted
                              ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                              : !studentName.trim()
                              ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                        >
                          {hasSubmitted ? '✓ Already Submitted' : studentName.trim() ? '📤 Submit to Teacher' : '⚠️ Enter Name First'}
                        </button>
                        <button
                          onClick={() => downloadAnswersAsCSV()}
                          disabled={!studentName.trim()}
                          className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                            !studentName.trim()
                              ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          💾 Download CSV
                        </button>
                      </div>
                      {hasSubmitted && (
                        <p className="text-xs text-green-700 mt-2 text-center italic">
                          ✓ Your work has been recorded. You can continue exploring!
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    ) : currentPage === 'questions' ? (
      /* Questions Page */
      <div>
        <div className="bg-indigo-50 rounded-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-indigo-900">💡 Engineering Questions</h3>
          <p className="text-sm text-gray-700 mb-4">
            These questions help you understand the physics and engineering principles behind stack stability.
            Click each question to reveal the answer and explanation.
          </p>
              <div className="space-y-3">
                {questions.map((q) => (
                  <div key={q.id} className="bg-white rounded-lg overflow-hidden">
                    <button
                      onClick={() => setActiveQuestion(activeQuestion === q.id ? null : q.id)}
                      className="w-full p-4 text-left hover:bg-gray-50 transition-colors flex items-center justify-between"
                    >
                      <span className="font-medium">
                        <span className="text-indigo-600 font-bold">Q{q.id}:</span> {q.question}
                      </span>
                      <Info className={`transition-transform ${activeQuestion === q.id ? 'rotate-180' : ''}`} />
                    </button>
                    {activeQuestion === q.id && (
                      <div className="p-4 bg-indigo-50 border-t">
                        <p className="text-sm mb-2"><strong>Concept:</strong> {q.concept}</p>
                        <p className="text-sm">{q.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : currentPage === 'code' ? (
          /* Python Code Page */
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6 border-2 border-purple-200">
              <h2 className="text-2xl font-bold mb-3 text-purple-900">💻 Computational Modeling with Python</h2>
              <p className="text-gray-700 mb-2">
                The simulator you've been using is built on mathematical models. Real engineers use programming 
                to implement and test these models at scale. Below are Python code snippets that demonstrate 
                key concepts from this stacking stability problem.
              </p>
              <p className="text-sm text-gray-600 italic">
                Study each code snippet and answer the questions to understand how computational modeling works!
              </p>
            </div>

            {/* Code Snippet 1: Calculating Masses */}
            <div className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white p-4">
                <h3 className="text-lg font-bold">Code Snippet 1: Calculating Layer Masses</h3>
              </div>
              <div className="p-4">
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mb-4">
                  <pre>{`import numpy as np

# Define wood properties (kg/m³)
densities = {
    'mahogany': 700,
    'pine': 500,
    'balsa': 150
}

# Block dimensions
block_size = 0.10  # 10 cm cube in meters
block_volume = block_size ** 3  # m³
blocks_per_layer = 9  # 3×3 arrangement

# Calculate mass for each layer
def calculate_layer_mass(wood_type):
    density = densities[wood_type]
    mass = density * block_volume * blocks_per_layer
    return mass

# Example: Calculate all layers
M_top = calculate_layer_mass('balsa')
M_mid = calculate_layer_mass('pine')
M_bot = calculate_layer_mass('mahogany')

print(f"Top layer mass: {M_top:.3f} kg")
print(f"Middle layer mass: {M_mid:.3f} kg")
print(f"Bottom layer mass: {M_bot:.3f} kg")`}</pre>
                </div>

                <div className="mb-4">
                  <label className="block font-bold text-gray-800 mb-2">
                    Question: Why do we multiply density by volume AND by blocks_per_layer? 
                    What would happen if we forgot the blocks_per_layer term?
                  </label>
                  <textarea
                    value={codeAnswers.q1}
                    onChange={(e) => setCodeAnswers({...codeAnswers, q1: e.target.value})}
                    className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                    rows="3"
                    placeholder="Type your answer here..."
                  />
                </div>

                {!revealedCodeAnswers.q1 ? (
                  <button
                    onClick={() => setRevealedCodeAnswers({...revealedCodeAnswers, q1: true})}
                    disabled={!codeAnswers.q1}
                    className={`w-full py-2 rounded-lg font-bold transition-colors ${
                      codeAnswers.q1
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {codeAnswers.q1 ? 'Reveal Answer' : 'Answer the Question First'}
                  </button>
                ) : (
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                    <p className="font-bold text-blue-900 mb-2">✓ Answer:</p>
                    <p className="text-sm text-gray-700">
                      We multiply by <code className="bg-gray-200 px-1 rounded">blocks_per_layer</code> because 
                      density × volume gives us the mass of ONE block, but each layer contains 9 blocks arranged 
                      in a 3×3 grid. Without this term, we'd only calculate the mass of a single block, not the 
                      entire layer. This is a common programming error—forgetting to scale from individual units 
                      to the total quantity needed.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Code Snippet 2: Normal Forces */}
            <div className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-green-500 text-white p-4">
                <h3 className="text-lg font-bold">Code Snippet 2: Computing Cumulative Normal Forces</h3>
              </div>
              <div className="p-4">
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mb-4">
                  <pre>{`g = 9.81  # acceleration due to gravity (m/s²)

# Calculate normal forces at each interface
def calculate_normal_forces(M_top, M_mid, M_bot):
    """
    Calculate cumulative normal forces at each interface.
    N_A: Top/Middle interface
    N_B: Middle/Bottom interface
    N_C: Bottom/Deck interface
    """
    N_A = M_top * g
    N_B = (M_top + M_mid) * g
    N_C = (M_top + M_mid + M_bot) * g
    
    return N_A, N_B, N_C

# Using our masses from before
N_A, N_B, N_C = calculate_normal_forces(M_top, M_mid, M_bot)

print(f"Normal force at A: {N_A:.2f} N")
print(f"Normal force at B: {N_B:.2f} N")
print(f"Normal force at C: {N_C:.2f} N")
print(f"\\nNotice: N_A < N_B < N_C (always true!)")`}</pre>
                </div>

                <div className="mb-4">
                  <label className="block font-bold text-gray-800 mb-2">
                    Question: The code shows that N_C = (M_top + M_mid + M_bot) × g. 
                    Explain in your own words why interface C must support the weight of ALL three layers, 
                    and what this means physically for the truck deck.
                  </label>
                  <textarea
                    value={codeAnswers.q2}
                    onChange={(e) => setCodeAnswers({...codeAnswers, q2: e.target.value})}
                    className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                    rows="3"
                    placeholder="Type your answer here..."
                  />
                </div>

                {!revealedCodeAnswers.q2 ? (
                  <button
                    onClick={() => setRevealedCodeAnswers({...revealedCodeAnswers, q2: true})}
                    disabled={!codeAnswers.q2}
                    className={`w-full py-2 rounded-lg font-bold transition-colors ${
                      codeAnswers.q2
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {codeAnswers.q2 ? 'Reveal Answer' : 'Answer the Question First'}
                  </button>
                ) : (
                  <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
                    <p className="font-bold text-green-900 mb-2">✓ Answer:</p>
                    <p className="text-sm text-gray-700">
                      Interface C is at the bottom of the entire stack, where it contacts the truck deck. 
                      Since it's holding up everything above it, it must support the combined weight of all 
                      three layers. Physically, this means the truck deck experiences the full force of the 
                      entire cargo load (converted to Newtons by multiplying mass by gravity). This is the 
                      principle of <strong>cumulative loading</strong>—each level down supports more weight. 
                      Engineers must ensure the deck can handle this total load to prevent structural failure.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Code Snippet 3: Monte Carlo Simulation */}
            <div className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-purple-500 text-white p-4">
                <h3 className="text-lg font-bold">Code Snippet 3: Monte Carlo Probability Simulation</h3>
              </div>
              <div className="p-4">
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mb-4">
                  <pre>{`import numpy as np

# Set random seed for reproducibility
np.random.seed(42)

# Friction coefficient distributions (real materials vary!)
mu_A_mean, mu_A_std = 0.22, 0.03  # Top interface (balsa)
mu_B_mean, mu_B_std = 0.28, 0.03  # Middle interface (pine)
mu_C_mean, mu_C_std = 0.35, 0.02  # Bottom interface (mahogany)

# Vehicle acceleration
a = 2.0  # m/s² (sharp turn)
mu_required = a / g  # ≈ 0.204

# Run 20,000 simulations
num_simulations = 20000

# Generate random μ values (normal distribution)
mu_A_samples = np.random.normal(mu_A_mean, mu_A_std, num_simulations)
mu_B_samples = np.random.normal(mu_B_mean, mu_B_std, num_simulations)
mu_C_samples = np.random.normal(mu_C_mean, mu_C_std, num_simulations)

# Calculate slip probability at each interface
prob_slip_A = (mu_A_samples < mu_required).mean()
prob_slip_B = (mu_B_samples < mu_required).mean()
prob_slip_C = (mu_C_samples < mu_required).mean()

print(f"Probability of slip at Interface A: {prob_slip_A*100:.1f}%")
print(f"Probability of slip at Interface B: {prob_slip_B*100:.1f}%")
print(f"Probability of slip at Interface C: {prob_slip_C*100:.1f}%")`}</pre>
                </div>

                <div className="mb-4">
                  <label className="block font-bold text-gray-800 mb-2">
                    Question: This code uses 20,000 random samples instead of just calculating with average μ values. 
                    Why would an engineer want to run thousands of simulations? What real-world uncertainty does this capture?
                  </label>
                  <textarea
                    value={codeAnswers.q3}
                    onChange={(e) => setCodeAnswers({...codeAnswers, q3: e.target.value})}
                    className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none"
                    rows="3"
                    placeholder="Type your answer here..."
                  />
                </div>

                {!revealedCodeAnswers.q3 ? (
                  <button
                    onClick={() => setRevealedCodeAnswers({...revealedCodeAnswers, q3: true})}
                    disabled={!codeAnswers.q3}
                    className={`w-full py-2 rounded-lg font-bold transition-colors ${
                      codeAnswers.q3
                        ? 'bg-purple-600 hover:bg-purple-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {codeAnswers.q3 ? 'Reveal Answer' : 'Answer the Question First'}
                  </button>
                ) : (
                  <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
                    <p className="font-bold text-purple-900 mb-2">✓ Answer:</p>
                    <p className="text-sm text-gray-700 mb-2">
                      Real materials don't have perfectly consistent friction coefficients—wood grain varies, 
                      surfaces may have moisture, dust, or wear. By running 20,000 simulations with random 
                      variations around the mean μ value, engineers estimate the <strong>probability of failure</strong> 
                      rather than just a single yes/no answer. This is called <strong>Monte Carlo simulation</strong>.
                    </p>
                    <p className="text-sm text-gray-700">
                      Instead of saying "it will definitely slip" or "it won't slip," we can say "there's a 
                      15.2% chance of slipping at interface A." This probabilistic approach helps engineers 
                      make informed decisions about safety factors and risk management.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Code Snippet 4: Center of Mass Calculation */}
            <div className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white p-4">
                <h3 className="text-lg font-bold">Code Snippet 4: Center of Mass & Tipping Analysis</h3>
              </div>
              <div className="p-4">
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mb-4">
                  <pre>{`def calculate_center_of_mass(M_top, M_mid, M_bot, block_size):
    """
    Calculate the height of the center of mass (COM) for the stack.
    Each layer's COM is at its geometric center.
    """
    # Heights of each layer's center
    z_top = 2 * block_size + block_size / 2  # 0.25 m
    z_mid = 1 * block_size + block_size / 2  # 0.15 m
    z_bot = 0 * block_size + block_size / 2  # 0.05 m
    
    # Weighted average by mass
    total_mass = M_top + M_mid + M_bot
    z_COM = (M_top * z_top + M_mid * z_mid + M_bot * z_bot) / total_mass
    
    return z_COM

def calculate_critical_tipping_acceleration(z_COM, stack_width):
    """
    Calculate the acceleration that would cause the stack to tip.
    """
    b_half = stack_width / 2  # Half-width of base
    a_crit = g * (b_half / z_COM)
    return a_crit

# Calculate for our stack
z_COM = calculate_center_of_mass(M_top, M_mid, M_bot, block_size)
stack_width = 3 * block_size  # 3 blocks wide
a_crit = calculate_critical_tipping_acceleration(z_COM, stack_width)

print(f"Center of mass height: {z_COM*100:.2f} cm")
print(f"Critical tipping acceleration: {a_crit:.2f} m/s²")
print(f"\\nCurrent acceleration: {a:.2f} m/s²")
if a < a_crit:
    print("✓ Stack is stable against tipping")
else:
    print("✗ Stack will TIP!")`}</pre>
                </div>

                <div className="mb-4">
                  <label className="block font-bold text-gray-800 mb-2">
                    Question: Look at the formula z_COM = (M_top × z_top + M_mid × z_mid + M_bot × z_bot) / total_mass. 
                    If we swap positions so the heavy mahogany is on top and light balsa is on bottom, 
                    will z_COM increase or decrease? How will this affect a_crit and tipping stability?
                  </label>
                  <textarea
                    value={codeAnswers.q4}
                    onChange={(e) => setCodeAnswers({...codeAnswers, q4: e.target.value})}
                    className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none"
                    rows="4"
                    placeholder="Type your answer here..."
                  />
                </div>

                {!revealedCodeAnswers.q4 ? (
                  <button
                    onClick={() => setRevealedCodeAnswers({...revealedCodeAnswers, q4: true})}
                    disabled={!codeAnswers.q4}
                    className={`w-full py-2 rounded-lg font-bold transition-colors ${
                      codeAnswers.q4
                        ? 'bg-orange-600 hover:bg-orange-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {codeAnswers.q4 ? 'Reveal Answer' : 'Answer the Question First'}
                  </button>
                ) : (
                  <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded">
                    <p className="font-bold text-orange-900 mb-2">✓ Answer:</p>
                    <p className="text-sm text-gray-700 mb-2">
                      If heavy mahogany goes on top, the M_top term becomes large and multiplies with the 
                      highest z value (z_top = 0.25 m). This pulls the center of mass <strong>upward</strong>, 
                      increasing z_COM.
                    </p>
                    <p className="text-sm text-gray-700 mb-2">
                      Since a_crit = g × (b_half / z_COM), when z_COM increases, a_crit <strong>decreases</strong> 
                      (they're inversely related). A lower a_crit means the stack will tip at a lower acceleration—
                      making it <strong>less stable</strong>.
                    </p>
                    <p className="text-sm text-gray-700 font-bold">
                      This is why engineers always put heavy items at the bottom: Low COM → High a_crit → More stable!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Summary Section */}
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-6 border-2 border-indigo-200">
              <h3 className="text-xl font-bold mb-3 text-indigo-900">🎓 Computational Thinking in Engineering</h3>
              <div className="space-y-2 text-sm text-gray-700">
                <p>
                  <strong>Key Skills You've Explored:</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li><strong>Mathematical Modeling:</strong> Translating physics equations into code</li>
                  <li><strong>Function Design:</strong> Creating reusable functions with clear inputs/outputs</li>
                  <li><strong>Probabilistic Analysis:</strong> Using Monte Carlo methods to handle uncertainty</li>
                  <li><strong>Data Validation:</strong> Testing edge cases (e.g., different stacking orders)</li>
                  <li><strong>Optimization:</strong> Using code to find the best configuration automatically</li>
                </ul>
                <p className="mt-4 pt-4 border-t">
                  <strong>💡 Extension Challenge:</strong> How would you modify the code to automatically find 
                  the optimal stacking order? Think about how you could test all 6 possible arrangements 
                  (3! = 6 permutations) and compare their z_COM and probability of sliding!
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default StackingStabilitySimulator;