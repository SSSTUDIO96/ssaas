
def check_braces(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    stack = []
    for i, line in enumerate(lines):
        for j, char in enumerate(line):
            if char == '{':
                stack.append(('{', i + 1, j + 1))
            elif char == '}':
                if not stack:
                    print(f"Error: Unexpected '}}' at line {i + 1}, col {j + 1}")
                    return
                last = stack.pop()
                if last[0] != '{':
                    print(f"Error: Mismatched '}}' at line {i + 1}, col {j + 1}. Expected closing for {last[0]} from line {last[1]}")
                    return
            elif char == '(':
                stack.append(('(', i + 1, j + 1))
            elif char == ')':
                if not stack:
                    print(f"Error: Unexpected ')' at line {i + 1}, col {j + 1}")
                    return
                last = stack.pop()
                if last[0] != '(':
                    print(f"Error: Mismatched ')' at line {i + 1}, col {j + 1}. Expected closing for {last[0]} from line {last[1]}")
                    return
    
    if stack:
        print("Error: Unclosed brackets:")
        for item in stack:
            print(f"  {item[0]} at line {item[1]}, col {item[2]}")
    else:
        print("Braces are balanced.")

check_braces("c:/Users/HLC/Downloads/Nguy-n-Tr-ng-Chi-n-main/pages/personnel/useSalaryData.ts")
