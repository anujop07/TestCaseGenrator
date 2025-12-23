# 🐛 Code Debugger Project

A powerful tool to find the smallest failing testcase between correct and buggy code.

## 🚀 Quick Start

### Backend
```bash
cd backend
npm install
npm start
```

### Frontend
```bash
cd frontend
npm install
npm start
```

Visit: `http://localhost:3000`

## 📝 Example Usage

### ✅ Working Example - Sum of Array

**Correct Code (C++):**
```cpp
#include <iostream>
using namespace std;
int main(){
    int n; 
    cin >> n; 
    int sum = 0; 
    for(int i = 0; i < n; i++){
        int x; 
        cin >> x; 
        sum += x;
    } 
    cout << sum;
    return 0;
}
```

**Wrong Code (C++) - Bug: adds +1 to each element:**
```cpp
#include <iostream>
using namespace std;
int main(){
    int n; 
    cin >> n; 
    int sum = 0; 
    for(int i = 0; i < n; i++){
        int x; 
        cin >> x; 
        sum += x + 1;  // BUG: adding +1
    } 
    cout << sum;
    return 0;
}
```

**Testcase Configuration:**
- Category: `Array`
- Data Type: `Array of Integers`
- Max Size: `10`
- Min Value: `1`
- Max Value: `100`
- Number of Testcases: `20`

**Expected Result:**
The debugger will find a testcase like:
```
Input:
3
5 10 15

Correct Output:
30

Wrong Output:
33
```

## ⚠️ Common Issues

### 1. TLE (Time Limit Exceeded)
**Problem:** Your code has an infinite loop or takes too long (>5 seconds).

**Example of BAD Code:**
```cpp
#include <iostream>
using namespace std;
int main(){
    int n; 
    cin >> n;
    while(true){  // INFINITE LOOP!
        // ...
    }
    return 0;
}
```

**Solution:** Fix the infinite loop in your code before testing.

### 2. Both Codes Timing Out
If both correct and wrong codes timeout, all testcases will be skipped.

**Check:**
- Make sure your "correct" code actually works and runs fast
- Test it manually with small inputs first
- Reduce the Max Size in testcase configuration

## 📂 File Structure

After running the debugger, files are saved in `backend/temp_runs/<session-id>/`:
- `testcases.txt` - All generated testcases
- `output1.txt` / `output_correct.txt` - Outputs from correct code
- `output2.txt` / `output_wrong.txt` - Outputs from wrong code
- `failing_testcase.txt` - The specific failing testcase

## 🎯 Features

1. **Code Debugger** - Compare two codes and find failing testcase
2. **Code Executor** - Run code with custom input
3. **Testcase Generator** - Generate random testcases

## 🔧 Supported Languages

- C++
- Python
- JavaScript
- Java

## 📊 Testcase Types

- **Single Value** - Single integer/string/character
- **Array** - Array of integers/strings/characters
- **2D Array/Matrix** - 2D arrays
- **Graph** - Weighted/Unweighted graphs

## 💡 Tips

1. Always test your "correct" code manually first
2. Start with small testcase sizes (Max Size: 5-10)
3. Use fewer testcases (10-20) for faster debugging
4. Check the session directory for detailed output files
5. The system finds the SMALLEST failing testcase by length

## 🐛 Debugging Your Code

If you get "SKIPPED: TLE (Time Limit Exceeded)":
1. Your code has an infinite loop
2. Your code is too slow (>5 seconds)
3. Test your code manually first
4. Reduce input size constraints

## 📝 License

MIT
