import React, { useState } from 'react';
import { Plus, X, Edit2, Dumbbell, Calendar, BarChart3, ChevronDown, ChevronUp, Save, ArrowLeft, Eye, Target, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const WorkoutTracker = () => {
  const [currentView, setCurrentView] = useState('home');
  const [workoutSplit, setWorkoutSplit] = useState({});
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [exerciseLibrary, setExerciseLibrary] = useState(new Set());
  const [selectedDay, setSelectedDay] = useState(null);
  const [currentWorkout, setCurrentWorkout] = useState(null);
  const [editingDay, setEditingDay] = useState(null);
  const [viewingHistory, setViewingHistory] = useState(null);
  const [viewingProgress, setViewingProgress] = useState(null);
  const [selectedExerciseForProgress, setSelectedExerciseForProgress] = useState('');

  // Initialize workout split setup
  const [splitSetup, setSplitSetup] = useState({
    dayName: '',
    exercises: []
  });

  // Get last workout data for an exercise
  const getLastWorkoutData = (exerciseName, dayName) => {
    const pastWorkouts = workoutHistory
      .filter(w => w.day === dayName)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    for (const workout of pastWorkouts) {
      const exercise = workout.exercises.find(ex => {
        const currentName = ex.currentAlternative === 0 ? ex.name : ex.alternatives[ex.currentAlternative - 1];
        return currentName === exerciseName;
      });
      if (exercise && exercise.sets.some(set => set.weight && set.reps)) {
        return exercise.sets.filter(set => set.weight && set.reps);
      }
    }
    return null;
  };

  // Get progress data for an exercise
  const getProgressData = (exerciseName) => {
    const progressData = [];
    
    workoutHistory
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .forEach(workout => {
        workout.exercises.forEach(exercise => {
          const currentName = exercise.currentAlternative === 0 ? exercise.name : exercise.alternatives[exercise.currentAlternative - 1];
          if (currentName === exerciseName) {
            const completedSets = exercise.sets.filter(set => set.weight && set.reps);
            if (completedSets.length > 0) {
              // Get the maximum weight for this workout
              const maxWeight = Math.max(...completedSets.map(set => parseFloat(set.weight) || 0));
              // Get the set with maximum weight and its reps
              const maxWeightSet = completedSets.find(set => parseFloat(set.weight) === maxWeight);
              
              progressData.push({
                date: workout.date,
                weight: maxWeight,
                reps: parseInt(maxWeightSet.reps) || 0,
                displayDate: new Date(workout.date).toLocaleDateString()
              });
            }
          }
        });
      });
    
    return progressData;
  };

  // Add exercise name to library
  const addToLibrary = (exerciseName) => {
    if (exerciseName.trim()) {
      setExerciseLibrary(prev => new Set([...prev, exerciseName.trim()]));
    }
  };

  // Add new day to split
  const addDay = () => {
    if (splitSetup.dayName.trim()) {
      // Add all exercise names to library
      splitSetup.exercises.forEach(ex => {
        addToLibrary(ex.name);
        ex.alternatives.forEach(alt => addToLibrary(alt));
      });

      const newSplit = {
        ...workoutSplit,
        [splitSetup.dayName]: splitSetup.exercises
      };
      setWorkoutSplit(newSplit);
      setSplitSetup({ dayName: '', exercises: [] });
    }
  };

  // Add exercise to current day being set up
  const addExercise = () => {
    const newExercise = {
      id: Date.now(),
      name: '',
      alternatives: [],
      currentAlternative: 0
    };
    setSplitSetup({
      ...splitSetup,
      exercises: [...splitSetup.exercises, newExercise]
    });
  };

  // Update exercise in setup
  const updateExercise = (exerciseId, field, value) => {
    setSplitSetup({
      ...splitSetup,
      exercises: splitSetup.exercises.map(ex => 
        ex.id === exerciseId ? { ...ex, [field]: value } : ex
      )
    });
  };

  // Add alternative exercise
  const addAlternative = (exerciseId) => {
    setSplitSetup({
      ...splitSetup,
      exercises: splitSetup.exercises.map(ex => 
        ex.id === exerciseId 
          ? { ...ex, alternatives: [...ex.alternatives, ''] }
          : ex
      )
    });
  };

  // Update alternative exercise
  const updateAlternative = (exerciseId, altIndex, value) => {
    setSplitSetup({
      ...splitSetup,
      exercises: splitSetup.exercises.map(ex => 
        ex.id === exerciseId 
          ? { 
              ...ex, 
              alternatives: ex.alternatives.map((alt, idx) => 
                idx === altIndex ? value : alt
              )
            }
          : ex
      )
    });
  };

  // Start workout for selected day
  const startWorkout = (dayName) => {
    const dayExercises = workoutSplit[dayName] || [];
    const workoutDate = new Date().toISOString().split('T')[0];
    
    const workoutData = {
      day: dayName,
      date: workoutDate,
      exercises: dayExercises.map(ex => ({
        ...ex,
        sets: [{ weight: '', reps: '' }]
      }))
    };
    setCurrentWorkout(workoutData);
    setCurrentView('workout');
  };

  // Update workout date
  const updateWorkoutDate = (newDate) => {
    setCurrentWorkout({
      ...currentWorkout,
      date: newDate
    });
  };

  // Add set to exercise
  const addSet = (exerciseId) => {
    setCurrentWorkout({
      ...currentWorkout,
      exercises: currentWorkout.exercises.map(ex => 
        ex.id === exerciseId 
          ? { ...ex, sets: [...ex.sets, { weight: '', reps: '' }] }
          : ex
      )
    });
  };

  // Update set data
  const updateSet = (exerciseId, setIndex, field, value) => {
    setCurrentWorkout({
      ...currentWorkout,
      exercises: currentWorkout.exercises.map(ex => 
        ex.id === exerciseId 
          ? {
              ...ex,
              sets: ex.sets.map((set, idx) => 
                idx === setIndex ? { ...set, [field]: value } : set
              )
            }
          : ex
      )
    });
  };

  // Switch exercise alternative
  const switchAlternative = (exerciseId, direction) => {
    setCurrentWorkout({
      ...currentWorkout,
      exercises: currentWorkout.exercises.map(ex => {
        if (ex.id === exerciseId) {
          const totalOptions = 1 + ex.alternatives.length;
          let newIndex = ex.currentAlternative + direction;
          if (newIndex < 0) newIndex = totalOptions - 1;
          if (newIndex >= totalOptions) newIndex = 0;
          return { ...ex, currentAlternative: newIndex };
        }
        return ex;
      })
    });
  };

  // Save workout
  const saveWorkout = () => {
    // Add all exercise names to library
    currentWorkout.exercises.forEach(ex => {
      addToLibrary(ex.name);
      ex.alternatives.forEach(alt => addToLibrary(alt));
    });

    setWorkoutHistory([...workoutHistory, currentWorkout]);
    setCurrentWorkout(null);
    setCurrentView('home');
  };

  // Get current exercise name (including alternatives)
  const getCurrentExerciseName = (exercise) => {
    if (exercise.currentAlternative === 0) {
      return exercise.name;
    }
    return exercise.alternatives[exercise.currentAlternative - 1];
  };

  // Remove exercise from setup
  const removeExercise = (exerciseId) => {
    setSplitSetup({
      ...splitSetup,
      exercises: splitSetup.exercises.filter(ex => ex.id !== exerciseId)
    });
  };

  // Delete day from split
  const deleteDay = (dayName) => {
    const newSplit = { ...workoutSplit };
    delete newSplit[dayName];
    setWorkoutSplit(newSplit);
  };

  // Remove set from exercise
  const removeSet = (exerciseId, setIndex) => {
    setCurrentWorkout({
      ...currentWorkout,
      exercises: currentWorkout.exercises.map(ex => 
        ex.id === exerciseId 
          ? { ...ex, sets: ex.sets.filter((_, idx) => idx !== setIndex) }
          : ex
      )
    });
  };

  // Home View
  if (currentView === 'home') {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-blue-600 text-white p-4">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Dumbbell size={24} />
            Workout Tracker
          </h1>
        </div>

        <div className="p-4 space-y-4">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setCurrentView('setup')}
              className="bg-white p-4 rounded-lg shadow-sm text-center hover:bg-gray-50 transition-colors"
            >
              <Edit2 className="mx-auto mb-2 text-blue-600" size={20} />
              <div className="text-sm font-medium">Setup Split</div>
            </button>
            <button
              onClick={() => setCurrentView('select-day')}
              className="bg-white p-4 rounded-lg shadow-sm text-center hover:bg-gray-50 transition-colors"
            >
              <Calendar className="mx-auto mb-2 text-green-600" size={20} />
              <div className="text-sm font-medium">Start Workout</div>
            </button>
            <button
              onClick={() => setCurrentView('history')}
              className="bg-white p-4 rounded-lg shadow-sm text-center hover:bg-gray-50 transition-colors"
            >
              <BarChart3 className="mx-auto mb-2 text-purple-600" size={20} />
              <div className="text-sm font-medium">History</div>
            </button>
            <button
              onClick={() => setCurrentView('progress')}
              className="bg-white p-4 rounded-lg shadow-sm text-center hover:bg-gray-50 transition-colors"
            >
              <TrendingUp className="mx-auto mb-2 text-orange-600" size={20} />
              <div className="text-sm font-medium">Progress</div>
            </button>
          </div>

          {/* Current Split Overview */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <h2 className="text-lg font-semibold mb-3">Your Split</h2>
            {Object.keys(workoutSplit).length === 0 ? (
              <p className="text-gray-500 text-center py-4">No workout split set up yet</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(workoutSplit).map(([dayName, exercises]) => (
                  <div key={dayName} className="border rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <div className="font-medium text-gray-900">{dayName}</div>
                      <div className="text-sm text-gray-500">{exercises.length} exercises</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Workouts */}
          {workoutHistory.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="text-lg font-semibold mb-3">Recent Workouts</h2>
              <div className="space-y-2">
                {workoutHistory.slice(-3).reverse().map((workout, index) => (
                  <div key={index} className="border rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <div className="font-medium text-gray-900">{workout.day}</div>
                      <div className="text-sm text-gray-500">{workout.date}</div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {workout.exercises.filter(ex => ex.sets.some(set => set.weight && set.reps)).length} exercises completed
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Exercise Library */}
          {exerciseLibrary.size > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="text-lg font-semibold mb-3">Exercise Library ({exerciseLibrary.size})</h2>
              <div className="text-sm text-gray-600 max-h-20 overflow-y-auto">
                {Array.from(exerciseLibrary).sort().join(', ')}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Setup View
  if (currentView === 'setup') {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-blue-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setCurrentView('home')}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Setup Workout Split</h1>
        </div>

        <div className="p-4 space-y-4">
          {/* Exercise Library */}
          {exerciseLibrary.size > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="text-lg font-semibold mb-3">Exercise Library</h2>
              <div className="max-h-32 overflow-y-auto">
                <div className="text-sm text-gray-600 space-y-1">
                  {Array.from(exerciseLibrary).sort().map(exercise => (
                    <div key={exercise} className="p-2 border rounded hover:bg-gray-50 cursor-pointer"
                         onClick={() => {
                           const currentExercise = splitSetup.exercises[splitSetup.exercises.length - 1];
                           if (currentExercise && !currentExercise.name) {
                             updateExercise(currentExercise.id, 'name', exercise);
                           }
                         }}>
                      {exercise}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Current Split */}
          {Object.keys(workoutSplit).length > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="text-lg font-semibold mb-3">Current Split</h2>
              {Object.entries(workoutSplit).map(([dayName, exercises]) => (
                <div key={dayName} className="border rounded-lg p-3 mb-2">
                  <div className="flex justify-between items-center mb-2">
                    <div className="font-medium text-gray-900">{dayName}</div>
                    <button
                      onClick={() => deleteDay(dayName)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="text-sm text-gray-600">
                    {exercises.map(ex => ex.name).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add New Day */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <h2 className="text-lg font-semibold mb-3">Add New Day</h2>
            
            <input
              type="text"
              placeholder="Day name (e.g., Push Day, Legs)"
              value={splitSetup.dayName}
              onChange={(e) => setSplitSetup({...splitSetup, dayName: e.target.value})}
              className="w-full p-3 border rounded-lg mb-3"
            />

            {/* Exercises for this day */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Exercises</h3>
                <button
                  onClick={addExercise}
                  className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm flex items-center gap-1"
                >
                  <Plus size={16} />
                  Add Exercise
                </button>
              </div>

              {splitSetup.exercises.map((exercise, index) => (
                <div key={exercise.id} className="border rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <input
                      type="text"
                      placeholder="Exercise name"
                      value={exercise.name}
                      onChange={(e) => updateExercise(exercise.id, 'name', e.target.value)}
                      className="flex-1 p-2 border rounded mr-2"
                    />
                    <button
                      onClick={() => removeExercise(exercise.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Alternatives */}
                  <div className="mt-2">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">Alternatives</span>
                      <button
                        onClick={() => addAlternative(exercise.id)}
                        className="text-blue-600 text-sm flex items-center gap-1"
                      >
                        <Plus size={14} />
                        Add Alternative
                      </button>
                    </div>
                    
                    {exercise.alternatives.map((alt, altIndex) => (
                      <input
                        key={altIndex}
                        type="text"
                        placeholder="Alternative exercise"
                        value={alt}
                        onChange={(e) => updateAlternative(exercise.id, altIndex, e.target.value)}
                        className="w-full p-2 border rounded mb-2 text-sm"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {splitSetup.dayName && splitSetup.exercises.length > 0 && (
              <button
                onClick={addDay}
                className="w-full bg-green-600 text-white p-3 rounded-lg mt-4 font-medium"
              >
                Save Day
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Select Day View
  if (currentView === 'select-day') {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-green-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setCurrentView('home')}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Select Workout Day</h1>
        </div>

        <div className="p-4 space-y-3">
          {Object.keys(workoutSplit).length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No workout split set up yet</p>
              <button
                onClick={() => setCurrentView('setup')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg"
              >
                Setup Split First
              </button>
            </div>
          ) : (
            Object.entries(workoutSplit).map(([dayName, exercises]) => (
              <button
                key={dayName}
                onClick={() => startWorkout(dayName)}
                className="w-full bg-white p-4 rounded-lg shadow-sm text-left hover:bg-gray-50 transition-colors"
              >
                <div className="font-medium text-gray-900 mb-1">{dayName}</div>
                <div className="text-sm text-gray-500">{exercises.length} exercises</div>
                <div className="text-xs text-gray-400 mt-1">
                  {exercises.slice(0, 3).map(ex => ex.name).join(', ')}
                  {exercises.length > 3 && '...'}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // Workout View
  if (currentView === 'workout' && currentWorkout) {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-green-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setCurrentView('home')}>
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{currentWorkout.day}</h1>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="date"
                value={currentWorkout.date}
                onChange={(e) => updateWorkoutDate(e.target.value)}
                className="text-sm bg-green-700 text-white border border-green-500 rounded px-2 py-1"
              />
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {currentWorkout.exercises.map((exercise, exerciseIndex) => {
            const currentExerciseName = getCurrentExerciseName(exercise);
            const lastWorkoutData = getLastWorkoutData(currentExerciseName, currentWorkout.day);
            
            return (
              <div key={exercise.id} className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex justify-between items-center mb-3">
                  <div className="font-medium text-gray-900">
                    {currentExerciseName}
                  </div>
                  {exercise.alternatives.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => switchAlternative(exercise.id, -1)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        onClick={() => switchAlternative(exercise.id, 1)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Last Workout Data */}
                {lastWorkoutData && (
                  <div className="bg-blue-50 rounded-lg p-3 mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Target size={16} className="text-blue-600" />
                      <span className="text-sm font-medium text-blue-800">Last Workout</span>
                    </div>
                    <div className="text-sm text-blue-700 space-y-1">
                      {lastWorkoutData.map((set, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>Set {idx + 1}:</span>
                          <span className="font-medium">{set.weight}kg × {set.reps}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Current Sets */}
                <div className="space-y-2">
                  {exercise.sets.map((set, setIndex) => (
                    <div key={setIndex} className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-500 w-8">
                        {setIndex + 1}
                      </span>
                      <input
                        type="number"
                        placeholder="Weight (kg)"
                        value={set.weight}
                        onChange={(e) => updateSet(exercise.id, setIndex, 'weight', e.target.value)}
                        className="flex-1 p-2 border rounded text-center"
                      />
                      <span className="text-sm text-gray-500">kg</span>
                      <input
                        type="number"
                        placeholder="Reps"
                        value={set.reps}
                        onChange={(e) => updateSet(exercise.id, setIndex, 'reps', e.target.value)}
                        className="flex-1 p-2 border rounded text-center"
                      />
                      <span className="text-sm text-gray-500">reps</span>
                      {exercise.sets.length > 1 && (
                        <button
                          onClick={() => removeSet(exercise.id, setIndex)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => addSet(exercise.id)}
                  className="w-full mt-3 p-2 border-2 border-dashed border-gray-300 text-gray-500 rounded-lg hover:border-blue-300 hover:text-blue-600 transition-colors"
                >
                  + Add Set
                </button>
              </div>
            );
          })}

          <button
            onClick={saveWorkout}
            className="w-full bg-green-600 text-white p-4 rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <Save size={20} />
            Save Workout
          </button>
        </div>
      </div>
    );
  }

  // Progress View
  if (currentView === 'progress') {
    const allExerciseNames = Array.from(exerciseLibrary).sort();
    
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-orange-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setCurrentView('home')}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Exercise Progress</h1>
        </div>

        <div className="p-4 space-y-4">
          {/* Exercise Selection */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Exercise
            </label>
            <select
              value={selectedExerciseForProgress}
              onChange={(e) => setSelectedExerciseForProgress(e.target.value)}
              className="w-full p-3 border rounded-lg"
            >
              <option value="">Choose an exercise...</option>
              {allExerciseNames.map(exercise => (
                <option key={exercise} value={exercise}>{exercise}</option>
              ))}
            </select>
          </div>

          {/* Progress Chart */}
          {selectedExerciseForProgress && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="text-lg font-semibold mb-3">{selectedExerciseForProgress} Progress</h2>
              
              {(() => {
                const progressData = getProgressData(selectedExerciseForProgress);
                
                if (progressData.length === 0) {
                  return (
                    <div className="text-center py-8 text-gray-500">
                      No workout data found for this exercise
                    </div>
                  );
                }

                return (
                  <div>
                    <div className="h-64 mb-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={progressData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="displayDate" 
                            fontSize={12}
                            angle={-45}
                            textAnchor="end"
                            height={60}
                          />
                          <YAxis fontSize={12} />
                          <Tooltip 
                            labelFormatter={(label) => `Date: ${label}`}
                            formatter={(value, name) => [
                              `${value}${name === 'weight' ? 'kg' : ''}`, 
                              name === 'weight' ? 'Max Weight' : 'Reps'
                            ]}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="weight" 
                            stroke="#f97316" 
                            strokeWidth={3}
                            dot={{ fill: '#f97316', strokeWidth: 2, r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    
                    {/* Progress Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-orange-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600">
                          {Math.max(...progressData.map(d => d.weight))}kg
                        </div>
                        <div className="text-sm text-gray-600">Max Weight</div>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600">
                          {progressData.length}
                        </div>
                        <div className="text-sm text-gray-600">Workouts</div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    );
  }

  // History View
  if (currentView === 'history' && !viewingHistory) {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-purple-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setCurrentView('home')}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Workout History</h1>
        </div>

        <div className="p-4 space-y-3">
          {workoutHistory.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No workouts recorded yet</p>
            </div>
          ) : (
            workoutHistory
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((workout, index) => (
                <div key={index} className="bg-white rounded-lg shadow-sm p-4">
                  <div className="flex justify-between items-center mb-2">
                    <div className="font-medium text-gray-900">{workout.day}</div>
                    <button
                      onClick={() => setViewingHistory(workout)}
                      className="text-purple-600 hover:text-purple-800 p-1 rounded hover:bg-purple-50"
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                  <div className="text-sm text-gray-500 mb-2">{workout.date}</div>
                  <div className="text-sm text-gray-600">
                    {workout.exercises.filter(ex => ex.sets.some(set => set.weight && set.reps)).length} / {workout.exercises.length} exercises completed
                  </div>
                </div>
              ))
          )}
        </div>
      </div>
    );
  }

  // Detailed History View
  if (viewingHistory) {
    return (
      <div className="max-w-md mx-auto bg-gray-50 min-h-screen">
        <div className="bg-purple-600 text-white p-4 flex items-center gap-3">
          <button onClick={() => setViewingHistory(null)}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold">{viewingHistory.day}</h1>
            <div className="text-sm opacity-90">{viewingHistory.date}</div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {viewingHistory.exercises.map((exercise, index) => {
            const currentName = getCurrentExerciseName(exercise);
            const completedSets = exercise.sets.filter(set => set.weight && set.reps);
            
            return (
              <div key={index} className="bg-white rounded-lg shadow-sm p-4">
                <div className="font-medium text-gray-900 mb-3">{currentName}</div>
                
                {completedSets.length > 0 ? (
                  <div className="space-y-2">
                    {completedSets.map((set, setIndex) => (
                      <div key={setIndex} className="flex justify-between items-center py-1">
                        <span className="text-sm text-gray-500">Set {setIndex + 1}</span>
                        <span className="font-medium">{set.weight}kg × {set.reps} reps</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic">No sets completed</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
};

export default WorkoutTracker;