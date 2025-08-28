const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

class OCRService {
  constructor() {
    this.worker = null;
    this.isInitialized = false;
  }

  /**
   * Initialize Tesseract worker
   */
  async initialize() {
    if (this.isInitialized) return;
    
    try {
      this.worker = await Tesseract.createWorker('eng');
      this.isInitialized = true;
      console.log('OCR Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize OCR Service:', error);
      throw error;
    }
  }

  /**
   * Preprocess image for better OCR results
   */
  async preprocessImage(imagePath) {
    try {
      const outputPath = imagePath.replace(/\.(jpg|jpeg|png)$/i, '_processed.png');
      
      await sharp(imagePath)
        .resize(2000, null, { withoutEnlargement: true })
        .grayscale()
        .normalize()
        .sharpen()
        .png()
        .toFile(outputPath);
      
      return outputPath;
    } catch (error) {
      console.error('Image preprocessing failed:', error);
      return imagePath; // Return original if preprocessing fails
    }
  }

  /**
   * Extract text from document using OCR
   */
  async extractText(filePath) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      let processedPath = filePath;
      
      // Preprocess image files for better OCR
      if (/\.(jpg|jpeg|png)$/i.test(filePath)) {
        processedPath = await this.preprocessImage(filePath);
      }

      const { data: { text, confidence } } = await this.worker.recognize(processedPath);
      
      // Clean up processed file if it was created
      if (processedPath !== filePath && fs.existsSync(processedPath)) {
        fs.unlinkSync(processedPath);
      }

      return {
        text: text.trim(),
        confidence,
        success: true
      };
    } catch (error) {
      console.error('OCR text extraction failed:', error);
      return {
        text: '',
        confidence: 0,
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Validate ID document
   */
  async validateIDDocument(filePath, expectedData = {}) {
    const ocrResult = await this.extractText(filePath);
    
    if (!ocrResult.success) {
      return {
        isValid: false,
        confidence: 0,
        errors: ['Failed to extract text from document'],
        extractedData: {}
      };
    }

    const text = ocrResult.text.toUpperCase();
    const extractedData = {};
    const errors = [];
    let confidence = ocrResult.confidence;

    // Extract ID number patterns
    const idPatterns = [
      /\b\d{8}\b/g, // 8-digit ID
      /\b\d{7,9}\b/g // 7-9 digit variations
    ];
    
    let foundIds = [];
    idPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) foundIds = foundIds.concat(matches);
    });
    
    if (foundIds.length > 0) {
      extractedData.idNumber = foundIds[0];
    }

    // Extract name patterns (look for common name indicators)
    const namePatterns = [
      /NAME[:\s]+([A-Z\s]+)/,
      /FULL NAME[:\s]+([A-Z\s]+)/,
      /([A-Z]{2,}\s+[A-Z]{2,}(?:\s+[A-Z]{2,})?)/
    ];
    
    namePatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        extractedData.fullName = match[1].trim();
      }
    });

    // Validate against expected data
    if (expectedData.idNumber && extractedData.idNumber) {
      if (extractedData.idNumber !== expectedData.idNumber) {
        errors.push('ID number does not match application data');
        confidence *= 0.7;
      }
    }

    if (expectedData.fullName && extractedData.fullName) {
      const similarity = this.calculateNameSimilarity(extractedData.fullName, expectedData.fullName);
      if (similarity < 0.7) {
        errors.push('Name does not match application data');
        confidence *= 0.8;
      }
    }

    // Check for document authenticity indicators
    const authenticityKeywords = ['REPUBLIC', 'KENYA', 'IDENTITY', 'CARD', 'PASSPORT'];
    const foundKeywords = authenticityKeywords.filter(keyword => text.includes(keyword));
    
    if (foundKeywords.length < 2) {
      errors.push('Document may not be authentic - missing key identifiers');
      confidence *= 0.6;
    }

    return {
      isValid: errors.length === 0,
      confidence: Math.round(confidence),
      errors,
      extractedData,
      rawText: ocrResult.text
    };
  }

  /**
   * Validate payslip document
   */
  async validatePayslip(filePath, expectedData = {}) {
    const ocrResult = await this.extractText(filePath);
    
    if (!ocrResult.success) {
      return {
        isValid: false,
        confidence: 0,
        errors: ['Failed to extract text from document'],
        extractedData: {}
      };
    }

    const text = ocrResult.text.toUpperCase();
    const extractedData = {};
    const errors = [];
    let confidence = ocrResult.confidence;

    // Extract salary/income patterns
    const salaryPatterns = [
      /GROSS[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
      /NET[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
      /BASIC[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
      /SALARY[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/
    ];
    
    salaryPatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        if (!extractedData.grossSalary || amount > extractedData.grossSalary) {
          extractedData.grossSalary = amount;
        }
      }
    });

    // Extract employee name
    const namePatterns = [
      /EMPLOYEE[\s\w]*[:\s]+([A-Z\s]+)/,
      /NAME[:\s]+([A-Z\s]+)/
    ];
    
    namePatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        extractedData.employeeName = match[1].trim();
      }
    });

    // Extract employer name
    const employerPatterns = [
      /EMPLOYER[\s\w]*[:\s]+([A-Z\s&]+)/,
      /COMPANY[\s\w]*[:\s]+([A-Z\s&]+)/
    ];
    
    employerPatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        extractedData.employerName = match[1].trim();
      }
    });

    // Extract pay period/date
    const datePatterns = [
      /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/g,
      /\b(\d{4}[/-]\d{1,2}[/-]\d{1,2})\b/g
    ];
    
    datePatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches && matches.length > 0) {
        extractedData.payDate = matches[0];
      }
    });

    // Validate against expected data
    if (expectedData.employeeName && extractedData.employeeName) {
      const similarity = this.calculateNameSimilarity(extractedData.employeeName, expectedData.employeeName);
      if (similarity < 0.7) {
        errors.push('Employee name does not match application data');
        confidence *= 0.8;
      }
    }

    if (expectedData.monthlyIncome && extractedData.grossSalary) {
      const incomeDifference = Math.abs(extractedData.grossSalary - expectedData.monthlyIncome) / expectedData.monthlyIncome;
      if (incomeDifference > 0.2) { // 20% tolerance
        errors.push('Salary amount significantly differs from declared income');
        confidence *= 0.7;
      }
    }

    // Check for payslip authenticity
    const payslipKeywords = ['PAYSLIP', 'SALARY', 'GROSS', 'NET', 'DEDUCTIONS', 'TAX'];
    const foundKeywords = payslipKeywords.filter(keyword => text.includes(keyword));
    
    if (foundKeywords.length < 3) {
      errors.push('Document may not be a valid payslip');
      confidence *= 0.6;
    }

    return {
      isValid: errors.length === 0,
      confidence: Math.round(confidence),
      errors,
      extractedData,
      rawText: ocrResult.text
    };
  }

  /**
   * Validate bank statement
   */
  async validateBankStatement(filePath, expectedData = {}) {
    const ocrResult = await this.extractText(filePath);
    
    if (!ocrResult.success) {
      return {
        isValid: false,
        confidence: 0,
        errors: ['Failed to extract text from document'],
        extractedData: {}
      };
    }

    const text = ocrResult.text.toUpperCase();
    const extractedData = {};
    const errors = [];
    let confidence = ocrResult.confidence;

    // Extract account holder name
    const namePatterns = [
      /ACCOUNT HOLDER[\s\w]*[:\s]+([A-Z\s]+)/,
      /NAME[:\s]+([A-Z\s]+)/,
      /CUSTOMER[\s\w]*[:\s]+([A-Z\s]+)/
    ];
    
    namePatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        extractedData.accountHolderName = match[1].trim();
      }
    });

    // Extract account number
    const accountPatterns = [
      /ACCOUNT[\s\w]*[:\s]+(\d{8,16})/,
      /A\/C[\s\w]*[:\s]+(\d{8,16})/
    ];
    
    accountPatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        extractedData.accountNumber = match[1];
      }
    });

    // Extract balance information
    const balancePatterns = [
      /BALANCE[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
      /CLOSING[\s\w]*[:\s]+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/
    ];
    
    balancePatterns.forEach(pattern => {
      const match = text.match(pattern);
      if (match && match[1]) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        extractedData.closingBalance = amount;
      }
    });

    // Extract transaction patterns to verify activity
    const transactionPatterns = [
      /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s+[A-Z\s]+\s+(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g
    ];
    
    let transactionCount = 0;
    transactionPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        transactionCount += matches.length;
      }
    });
    
    extractedData.transactionCount = transactionCount;

    // Validate against expected data
    if (expectedData.accountHolderName && extractedData.accountHolderName) {
      const similarity = this.calculateNameSimilarity(extractedData.accountHolderName, expectedData.accountHolderName);
      if (similarity < 0.7) {
        errors.push('Account holder name does not match application data');
        confidence *= 0.8;
      }
    }

    // Check for bank statement authenticity
    const bankKeywords = ['BANK', 'STATEMENT', 'ACCOUNT', 'BALANCE', 'TRANSACTION', 'DATE'];
    const foundKeywords = bankKeywords.filter(keyword => text.includes(keyword));
    
    if (foundKeywords.length < 4) {
      errors.push('Document may not be a valid bank statement');
      confidence *= 0.6;
    }

    // Check for sufficient transaction activity
    if (transactionCount < 5) {
      errors.push('Insufficient transaction activity detected');
      confidence *= 0.8;
    }

    return {
      isValid: errors.length === 0,
      confidence: Math.round(confidence),
      errors,
      extractedData,
      rawText: ocrResult.text
    };
  }

  /**
   * Calculate name similarity using Levenshtein distance
   */
  calculateNameSimilarity(name1, name2) {
    const normalize = (str) => str.toUpperCase().replace(/[^A-Z\s]/g, '').trim();
    const n1 = normalize(name1);
    const n2 = normalize(name2);
    
    const distance = this.levenshteinDistance(n1, n2);
    const maxLength = Math.max(n1.length, n2.length);
    
    return maxLength === 0 ? 1 : 1 - (distance / maxLength);
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Process document based on type
   */
  async processDocument(filePath, documentType, expectedData = {}) {
    try {
      switch (documentType) {
        case 'id':
        case 'id_document':
          return await this.validateIDDocument(filePath, expectedData);
        
        case 'payslip':
        case 'proof_of_income':
          return await this.validatePayslip(filePath, expectedData);
        
        case 'bank_statement':
          return await this.validateBankStatement(filePath, expectedData);
        
        default:
          // Generic text extraction for other document types
          const result = await this.extractText(filePath);
          return {
            isValid: result.success,
            confidence: result.confidence,
            errors: result.success ? [] : ['Failed to process document'],
            extractedData: { text: result.text },
            rawText: result.text
          };
      }
    } catch (error) {
      console.error('Document processing failed:', error);
      return {
        isValid: false,
        confidence: 0,
        errors: ['Document processing failed: ' + error.message],
        extractedData: {},
        rawText: ''
      };
    }
  }

  /**
   * Cleanup resources
   */
  async cleanup() {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }
}

// Export singleton instance
module.exports = new OCRService();