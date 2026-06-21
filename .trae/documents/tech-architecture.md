## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "React + TypeScript"
        "React Router"
        "Zustand 状态管理"
        "Tailwind CSS"
    end
    subgraph "数据层"
        "IndexedDB"
        "idb 封装库"
    end
    "React + TypeScript" --> "Zustand 状态管理"
    "Zustand 状态管理" --> "idb 封装库"
    "idb 封装库" --> "IndexedDB"
    "React Router" --> "React + TypeScript"
```

纯前端架构，所有数据存储在浏览器 IndexedDB 中，无需后端服务。

## 2. 技术说明

- **前端框架**：React 18 + TypeScript + Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **路由**：React Router DOM v6
- **数据存储**：IndexedDB（使用 idb 库封装）
- **图表库**：Recharts（轻量React图表库）
- **音频可视化**：wavesurfer.js
- **图标**：lucide-react
- **初始化工具**：vite-init（react-ts 模板）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 数据看板首页 |
| `/keyboards` | 键盘列表页 |
| `/keyboards/new` | 添加键盘 |
| `/keyboards/:id` | 键盘详情页 |
| `/keyboards/:id/edit` | 编辑键盘 |
| `/sound-library` | 打字音库 |
| `/change-records` | 更换记录列表 |

## 4. API定义

无后端API，数据通过 IndexedDB 直接存取。

## 5. 服务器架构图

不适用（纯前端项目）

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Keyboard" {
        string id PK
        string brand
        string model
        string layout
        string status
        date purchaseDate
        number price
        string notes
        datetime createdAt
        datetime updatedAt
    }
    "Switch" {
        string id PK
        string keyboardId FK
        string brand
        string type
        string stabilizerModel
        boolean isCurrent
        date installedDate
    }
    "Keycap" {
        string id PK
        string keyboardId FK
        string material
        string profile
        string colorway
        boolean isCurrent
        date installedDate
    }
    "KeyboardPhoto" {
        string id PK
        string keyboardId FK
        blob data
        string mimeType
        datetime uploadedAt
    }
    "TypingSound" {
        string id PK
        string keyboardId FK
        string switchId FK
        string keycapId FK
        blob audioData
        string audioMimeType
        string feelNote
        number duration
        datetime recordedAt
    }
    "ChangeRecord" {
        string id PK
        string keyboardId FK
        string changeType
        string beforeSnapshot
        string afterSnapshot
        string feelNote
        date changeDate
        datetime createdAt
    }
    "Keyboard" ||--o{ "Switch" : "has"
    "Keyboard" ||--o{ "Keycap" : "has"
    "Keyboard" ||--o{ "KeyboardPhoto" : "has"
    "Keyboard" ||--o{ "TypingSound" : "has"
    "Keyboard" ||--o{ "ChangeRecord" : "has"
    "Switch" ||--o{ "TypingSound" : "recorded with"
    "Keycap" ||--o{ "TypingSound" : "recorded with"
```

### 6.2 数据定义语言

```sql
-- IndexedDB 对象仓库定义（概念性描述）

-- 键盘主表
CREATE OBJECT_STORE keyboards (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  layout TEXT,
  status TEXT DEFAULT 'in_use',  -- in_use / stored / sold / pending_repair
  purchaseDate DATE,
  price REAL,
  notes TEXT,
  createdAt DATETIME DEFAULT NOW,
  updatedAt DATETIME DEFAULT NOW
);
INDEX idx_status ON keyboards(status);
INDEX idx_brand ON keyboards(brand);

-- 轴体表
CREATE OBJECT_STORE switches (
  id TEXT PRIMARY KEY,
  keyboardId TEXT NOT NULL REFERENCES keyboards(id),
  brand TEXT NOT NULL,
  type TEXT,
  stabilizerModel TEXT,
  isCurrent BOOLEAN DEFAULT TRUE,
  installedDate DATE,
);
INDEX idx_keyboardId ON switches(keyboardId);
INDEX idx_isCurrent ON switches(isCurrent);

-- 键帽表
CREATE OBJECT_STORE keycaps (
  id TEXT PRIMARY KEY,
  keyboardId TEXT NOT NULL REFERENCES keyboards(id),
  material TEXT,
  profile TEXT,
  colorway TEXT,
  isCurrent BOOLEAN DEFAULT TRUE,
  installedDate DATE,
);
INDEX idx_keyboardId ON keycaps(keyboardId);

-- 键盘照片表
CREATE OBJECT_STORE keyboardPhotos (
  id TEXT PRIMARY KEY,
  keyboardId TEXT NOT NULL REFERENCES keyboards(id),
  data BLOB,
  mimeType TEXT,
  uploadedAt DATETIME DEFAULT NOW,
);
INDEX idx_keyboardId ON keyboardPhotos(keyboardId);

-- 打字音记录表
CREATE OBJECT_STORE typingSounds (
  id TEXT PRIMARY KEY,
  keyboardId TEXT NOT NULL REFERENCES keyboards(id),
  switchId TEXT REFERENCES switches(id),
  keycapId TEXT REFERENCES keycaps(id),
  audioData BLOB,
  audioMimeType TEXT,
  feelNote TEXT,
  duration REAL,
  recordedAt DATETIME DEFAULT NOW,
);
INDEX idx_keyboardId ON typingSounds(keyboardId);

-- 更换记录表
CREATE OBJECT_STORE changeRecords (
  id TEXT PRIMARY KEY,
  keyboardId TEXT NOT NULL REFERENCES keyboards(id),
  changeType TEXT NOT NULL,  -- switch / keycap
  beforeSnapshot TEXT,  -- JSON序列化的旧配置
  afterSnapshot TEXT,   -- JSON序列化的新配置
  feelNote TEXT,
  changeDate DATE,
  createdAt DATETIME DEFAULT NOW,
);
INDEX idx_keyboardId ON changeRecords(keyboardId);
INDEX idx_changeType ON changeRecords(changeType);
```
