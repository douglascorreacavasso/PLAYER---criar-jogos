"""Dedicated storage for canonical pilot, isolated from legacy saves."""
from project_store import ProjectStore, StoreError

SCHEMA = 'player.project/2'

def check_document(doc):
    # Full semantic validation belongs to the canonical JS core on import/open.
    # This envelope check prevents legacy records and malformed basic structures.
    if (not isinstance(doc, dict) or doc.get('schema') != SCHEMA
            or not isinstance(doc.get('name'), str)
            or type(doc.get('revision')) is not int or doc['revision'] < 0
            or not isinstance(doc.get('scenes'), list) or not doc['scenes']
            or not isinstance(doc.get('assets'), list)):
        raise StoreError('Documento canônico inválido')
    return doc

class CanonicalStore(ProjectStore):
    def save_document(self, document, expected):
        doc = check_document(document)
        if type(expected) is not int or expected < 0:
            raise StoreError('Revisão de disco inválida')
        return self.unwrap(self.save({'id': doc.get('id'), 'nome': doc['name'],
                                      '_rev': expected, 'document': doc}))

    @staticmethod
    def unwrap(record):
        doc = check_document(record.get('document'))
        if doc.get('id') != record['id']:
            raise StoreError('ID do documento incompatível', 409)
        return {'document': doc, 'diskRevision': record['_rev']}

    def read_document(self, ident):
        return self.unwrap(self.read(ident))

    def recover_document(self, ident, expected):
        return self.unwrap(self.recover(ident, expected))
