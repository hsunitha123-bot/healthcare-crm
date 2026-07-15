-- Healthcare CRM Database Schema
-- Generated for MySQL 8.0+
-- Run with: mysql -u root -p assessment < database/schema.sql
-- Database: assessment

CREATE DATABASE IF NOT EXISTS assessment
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE assessment;

-- Sales Representatives
CREATE TABLE sales_rep (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    territory VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sales_rep_email (email),
    INDEX idx_sales_rep_territory (territory)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Healthcare Professionals
CREATE TABLE hcp (
    id VARCHAR(36) PRIMARY KEY,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    speciality VARCHAR(255) NOT NULL,
    hospital VARCHAR(500) NOT NULL,
    city VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_hcp_name (last_name, first_name),
    INDEX idx_hcp_hospital (hospital),
    INDEX idx_hcp_city (city),
    INDEX idx_hcp_speciality (speciality)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Interactions
CREATE TABLE interaction (
    id VARCHAR(36) PRIMARY KEY,
    hcp_id VARCHAR(36) NOT NULL,
    rep_id VARCHAR(36) NOT NULL,
    interaction_type VARCHAR(50) NOT NULL,
    visit_date DATE NOT NULL,
    duration INT NOT NULL COMMENT 'Duration in minutes',
    raw_notes TEXT NOT NULL,
    ai_summary TEXT,
    sentiment VARCHAR(50),
    next_action TEXT,
    follow_up_date DATE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_interaction_hcp_id (hcp_id),
    INDEX idx_interaction_rep_id (rep_id),
    INDEX idx_interaction_visit_date (visit_date),
    INDEX idx_interaction_type (interaction_type),
    INDEX idx_interaction_created_at (created_at),
    CONSTRAINT fk_interaction_hcp FOREIGN KEY (hcp_id) REFERENCES hcp(id) ON DELETE CASCADE,
    CONSTRAINT fk_interaction_rep FOREIGN KEY (rep_id) REFERENCES sales_rep(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Interaction Products
CREATE TABLE interaction_products (
    id VARCHAR(36) PRIMARY KEY,
    interaction_id VARCHAR(36) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    discussion_type VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_interaction_products_interaction_id (interaction_id),
    CONSTRAINT fk_interaction_products_interaction FOREIGN KEY (interaction_id) REFERENCES interaction(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Interaction Entities (extracted entities by AI)
CREATE TABLE interaction_entities (
    id VARCHAR(36) PRIMARY KEY,
    interaction_id VARCHAR(36) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_value VARCHAR(500) NOT NULL,
    confidence FLOAT NOT NULL DEFAULT 0.0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_interaction_entities_interaction_id (interaction_id),
    INDEX idx_interaction_entities_type (entity_type),
    CONSTRAINT fk_interaction_entities_interaction FOREIGN KEY (interaction_id) REFERENCES interaction(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Logs
CREATE TABLE audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    interaction_id VARCHAR(36) NOT NULL,
    action VARCHAR(100) NOT NULL,
    old_value JSON,
    new_value JSON,
    user VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_logs_interaction_id (interaction_id),
    INDEX idx_audit_logs_created_at (created_at),
    CONSTRAINT fk_audit_logs_interaction FOREIGN KEY (interaction_id) REFERENCES interaction(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed admin user (password: admin123 - bcrypt hash)
INSERT INTO sales_rep (id, name, email, territory, password_hash, is_active) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'Admin User', 'admin@crm.local', 'Global', '$2b$12$LQv3c1yqBWVHxkd0L7k1OeJ1x8R2mF4nK9pL3vQ7wX5yZ2aB8cD0e', 1);
