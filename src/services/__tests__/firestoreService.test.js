import {
  createDocument,
  readDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
  createCustomer
} from '../firestoreService';

// Mock Firebase modules
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({}))
}));

// Create a more comprehensive mock for Firestore
const mockCollection = jest.fn();
const mockDoc = jest.fn();
const mockAddDoc = jest.fn();
const mockGetDoc = jest.fn();
const mockGetDocs = jest.fn();
const mockUpdateDoc = jest.fn();
const mockDeleteDoc = jest.fn();
const mockQuery = jest.fn();
const mockWhere = jest.fn();
const mockOrderBy = jest.fn();
const mockLimit = jest.fn();
const mockStartAfter = jest.fn();
const mockServerTimestamp = jest.fn(() => new Date());

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: (db, name) => {
    mockCollection(name);
    return { id: name };
  },
  doc: (collection, id) => {
    mockDoc(collection.id, id);
    return { id, collection };
  },
  addDoc: async (collection, data) => {
    mockAddDoc(collection.id, data);
    return { id: 'new-doc-id' };
  },
  getDoc: async (docRef) => {
    mockGetDoc(docRef.collection.id, docRef.id);
    return {
      id: docRef.id,
      exists: () => true,
      data: () => ({ name: 'Test Document' })
    };
  },
  getDocs: async (query) => {
    mockGetDocs(query);
    return {
      docs: [
        {
          id: 'doc1',
          data: () => ({ name: 'Document 1' })
        },
        {
          id: 'doc2',
          data: () => ({ name: 'Document 2' })
        }
      ]
    };
  },
  updateDoc: async (docRef, data) => {
    mockUpdateDoc(docRef.collection.id, docRef.id, data);
    return {};
  },
  deleteDoc: async (docRef) => {
    mockDeleteDoc(docRef.collection.id, docRef.id);
    return {};
  },
  query: (...args) => {
    mockQuery(...args);
    return args;
  },
  where: (...args) => {
    mockWhere(...args);
    return { type: 'where', args };
  },
  orderBy: (...args) => {
    mockOrderBy(...args);
    return { type: 'orderBy', args };
  },
  limit: (limitCount) => {
    mockLimit(limitCount);
    return { type: 'limit', value: limitCount };
  },
  startAfter: (doc) => {
    mockStartAfter(doc);
    return { type: 'startAfter', value: doc };
  },
  serverTimestamp: () => {
    return mockServerTimestamp();
  }
}));

// Import your Firestore service to test
import '../firestoreService';

describe('Firestore Service', () => {
  // Clear all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createDocument', () => {
    it('should create a document with timestamps', async () => {
      const data = { name: 'Test Document' };
      const result = await createDocument('test-collection', data);
      
      expect(mockCollection).toHaveBeenCalledWith('test-collection');
      expect(mockAddDoc).toHaveBeenCalled();
      
      // Verify timestamps were added
      const addDocCall = mockAddDoc.mock.calls[0];
      expect(addDocCall[1]).toHaveProperty('createdAt');
      expect(addDocCall[1]).toHaveProperty('updatedAt');
      expect(addDocCall[1]).toHaveProperty('name', 'Test Document');
      
      expect(result).toHaveProperty('id');
    });
  });

  describe('readDocument', () => {
    it('should read a document by id', async () => {
      const result = await readDocument('test-collection', 'doc123');
      
      expect(mockCollection).toHaveBeenCalledWith('test-collection');
      expect(mockDoc).toHaveBeenCalledWith('test-collection', 'doc123');
      expect(mockGetDoc).toHaveBeenCalled();
      
      expect(result).toHaveProperty('id', 'doc123');
      expect(result).toHaveProperty('name', 'Test Document');
    });
  });

  describe('updateDocument', () => {
    it('should update a document with updated timestamp', async () => {
      const data = { name: 'Updated Document' };
      await updateDocument('test-collection', 'doc123', data);
      
      expect(mockCollection).toHaveBeenCalledWith('test-collection');
      expect(mockDoc).toHaveBeenCalledWith('test-collection', 'doc123');
      expect(mockUpdateDoc).toHaveBeenCalled();
      
      // Verify updatedAt timestamp was added
      const updateDocCall = mockUpdateDoc.mock.calls[0];
      expect(updateDocCall[2]).toHaveProperty('updatedAt');
      expect(updateDocCall[2]).toHaveProperty('name', 'Updated Document');
    });
  });

  describe('deleteDocument', () => {
    it('should delete a document', async () => {
      await deleteDocument('test-collection', 'doc123');
      
      expect(mockCollection).toHaveBeenCalledWith('test-collection');
      expect(mockDoc).toHaveBeenCalledWith('test-collection', 'doc123');
      expect(mockDeleteDoc).toHaveBeenCalled();
    });
  });

  describe('queryDocuments', () => {
    it('should query documents with filters', async () => {
      const filters = [
        { field: 'type', operator: '==', value: 'product' },
        { field: 'price', operator: '>', value: 10 }
      ];
      
      const result = await queryDocuments('products', filters);
      
      expect(mockCollection).toHaveBeenCalledWith('products');
      expect(mockWhere).toHaveBeenCalledTimes(2);
      expect(mockQuery).toHaveBeenCalled();
      expect(mockGetDocs).toHaveBeenCalled();
      
      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('id', 'doc1');
      expect(result[1]).toHaveProperty('id', 'doc2');
    });

    it('should query documents with ordering', async () => {
      const filters = [];
      const sortBy = { field: 'name', direction: 'asc' };
      
      await queryDocuments('products', filters, sortBy);
      
      expect(mockOrderBy).toHaveBeenCalledWith('name', 'asc');
    });

    it('should query documents with pagination', async () => {
      const filters = [];
      const sortBy = null;
      const pagination = { limitCount: 10, startAfterDoc: { id: 'lastDoc' } };
      
      await queryDocuments('products', filters, sortBy, pagination);
      
      expect(mockLimit).toHaveBeenCalledWith(10);
      expect(mockStartAfter).toHaveBeenCalledWith({ id: 'lastDoc' });
    });
  });

  describe('createCustomer', () => {
    it('should call createDocument with customers collection', async () => {
      const customerData = { name: 'John Doe', email: 'john@example.com' };
      
      await createCustomer(customerData);
      
      expect(mockCollection).toHaveBeenCalledWith('customers');
      expect(mockAddDoc).toHaveBeenCalled();
      
      // Verify the customer data was passed
      const addDocCall = mockAddDoc.mock.calls[0];
      expect(addDocCall[1]).toHaveProperty('name', 'John Doe');
      expect(addDocCall[1]).toHaveProperty('email', 'john@example.com');
    });
  });
}); 