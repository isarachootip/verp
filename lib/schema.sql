-- SQL Schema for vehicle repossession system
-- Compatible with PostgreSQL

-- -------------------------------------------------------------
-- 1. Brands Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brands (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- 2. Institutions Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS institutions (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    contact_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- 3. Field Agents Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS field_agents (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(50) NOT NULL UNIQUE,
    address TEXT NOT NULL,
    zone VARCHAR(100) NOT NULL,
    newsletter BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(50) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'busy', 'off')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- 4. Loans Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loans (
    id VARCHAR(50) PRIMARY KEY,
    contract_no VARCHAR(100) NOT NULL UNIQUE,
    borrower_name VARCHAR(255) NOT NULL,
    borrower_id_no VARCHAR(50) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    company VARCHAR(255) NOT NULL,
    vehicle_info TEXT NOT NULL,
    license_plate VARCHAR(100) NOT NULL,
    chassis_no VARCHAR(100) NOT NULL UNIQUE,
    loan_amount DECIMAL(15, 2) NOT NULL,
    monthly_payment DECIMAL(15, 2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    overdue_months INTEGER NOT NULL DEFAULT 0,
    overdue_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'overdue', 'repossession', 'repossessed', 'settled')),
    last_payment_date DATE,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- 5. Repossession Jobs Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS repossession_jobs (
    id VARCHAR(50) PRIMARY KEY,
    job_no VARCHAR(100) NOT NULL UNIQUE,
    contract_no VARCHAR(100) NOT NULL,
    borrower_name VARCHAR(255) NOT NULL,
    debt_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    overdue_info VARCHAR(100) NOT NULL,
    status_code VARCHAR(50) NOT NULL,
    color VARCHAR(50) NOT NULL,
    chassis_no VARCHAR(100) NOT NULL,
    license_plate VARCHAR(100) NOT NULL,
    institution_id VARCHAR(50) REFERENCES institutions(id) ON DELETE SET NULL,
    assigned_agent_id VARCHAR(50) REFERENCES field_agents(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'assigned', 'in_progress', 'found', 'repossessed', 'closed', 'cancelled')),
    source VARCHAR(50) NOT NULL DEFAULT 'manual' CHECK (source IN ('pdf', 'manual')),
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- 6. Info Requests Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS info_requests (
    id VARCHAR(50) PRIMARY KEY,
    agent_id VARCHAR(50) NOT NULL REFERENCES field_agents(id) ON DELETE CASCADE,
    loan_id VARCHAR(50) NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
    plate VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    photos TEXT[] DEFAULT '{}', -- array of data URLs/photo links
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    note TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMP WITH TIME ZONE
);

-- -------------------------------------------------------------
-- 7. Chat Messages Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_messages (
    id VARCHAR(50) PRIMARY KEY,
    agent_id VARCHAR(50) NOT NULL REFERENCES field_agents(id) ON DELETE CASCADE,
    sender VARCHAR(50) NOT NULL CHECK (sender IN ('officer', 'agent')),
    text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -------------------------------------------------------------
-- Indexes for Performance & Search Optimization
-- -------------------------------------------------------------

-- Loans Indexes (Search by contract, plate, borrower ID, borrower name)
CREATE INDEX IF NOT EXISTS idx_loans_contract_no ON loans(contract_no);
CREATE INDEX IF NOT EXISTS idx_loans_license_plate ON loans(license_plate);
CREATE INDEX IF NOT EXISTS idx_loans_borrower_id_no ON loans(borrower_id_no);
CREATE INDEX IF NOT EXISTS idx_loans_borrower_name ON loans(borrower_name);

-- Repossession Jobs Indexes
CREATE INDEX IF NOT EXISTS idx_jobs_contract_no ON repossession_jobs(contract_no);
CREATE INDEX IF NOT EXISTS idx_jobs_license_plate ON repossession_jobs(license_plate);
CREATE INDEX IF NOT EXISTS idx_jobs_assigned_agent ON repossession_jobs(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_jobs_institution ON repossession_jobs(institution_id);

-- Info Requests Indexes
CREATE INDEX IF NOT EXISTS idx_info_requests_agent ON info_requests(agent_id);
CREATE INDEX IF NOT EXISTS idx_info_requests_loan ON info_requests(loan_id);
CREATE INDEX IF NOT EXISTS idx_info_requests_status ON info_requests(status);

-- Chat Messages Indexes
CREATE INDEX IF NOT EXISTS idx_chat_messages_agent ON chat_messages(agent_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
