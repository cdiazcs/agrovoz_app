"""Contrato Fase I: sin red, proveedor simulado explícitamente."""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
import main
from services import llm

HTTP_CLIENT = httpx.AsyncClient
QUESTION = {'crop': 'papa', 'question': 'Las hojas están amarillas, ¿qué reviso?'}


class PhaseI(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {
            'AGROVOZ_LLM_BASE_URL': 'http://ollama.test/v1/',
            'AGROVOZ_MODEL': 'llama3.2:1b', 'AGROVOZ_LLM_API_KEY': '',
            'AGROVOZ_LLM_TIMEOUT_SECONDS': '120',
        })
        self.env.start()
        self.addCleanup(self.env.stop)
        self.client = TestClient(main.app)

    def request_provider(self, handler):
        def factory(**kwargs):
            self.assertEqual(kwargs['timeout'], 120)
            self.assertFalse(kwargs['follow_redirects'])
            return HTTP_CLIENT(transport=httpx.MockTransport(handler), **kwargs)
        with patch.object(llm.httpx, 'AsyncClient', side_effect=factory):
            return self.client.post('/api/consult', json=QUESTION)

    def test_health_only_reports_configuration(self):
        with patch.object(llm.httpx, 'AsyncClient', side_effect=AssertionError('No debe llamar al proveedor')):
            response = self.client.get('/health')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok', 'provider_configured': True})

    def test_missing_and_blank_configuration(self):
        for base in ('', '   '):
            with self.subTest(base=base), patch.dict(os.environ, {'AGROVOZ_LLM_BASE_URL': base}):
                self.assertFalse(self.client.get('/health').json()['provider_configured'])
                self.assertEqual(self.client.post('/api/consult', json=QUESTION).status_code, 503)

    def test_real_provider_contract_without_mock_advice(self):
        answer = 'No puedo confirmar una causa. Observa las hojas y consulta a un agrónomo.'
        def handler(request):
            import json
            payload = json.loads(request.content)
            self.assertEqual(str(request.url), 'http://ollama.test/v1/chat/completions')
            self.assertEqual(payload['model'], 'llama3.2:1b')
            self.assertIn(QUESTION['question'], payload['messages'][1]['content'])
            self.assertIn('No atribuyas fuentes', payload['messages'][0]['content'])
            self.assertNotIn('authorization', request.headers)
            return httpx.Response(200, json={'choices': [{'message': {'content': answer}}]})
        response = self.request_provider(handler)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(set(data), {'headline', 'observation', 'steps', 'source', 'limitations', 'provider'})
        self.assertEqual(data['observation'], answer)
        self.assertEqual(data['provider'], 'llama3.2:1b')
        self.assertTrue(all(isinstance(data[k], str) for k in data if k != 'steps'))
        self.assertIsInstance(data['steps'], list)
        self.assertTrue(all(isinstance(step, str) for step in data['steps']))

    def provider_answer(self, answer):
        response = self.request_provider(lambda request: httpx.Response(200, json={'choices': [{'message': {'content': answer}}]}))
        self.assertEqual(response.status_code, 200)
        return response.json()['observation']

    def test_prompt_labels_are_removed(self):
        cases = {
            'Síntoma declarado: Mencionas hojas amarillas en papa.\nIncertidumbre sobre causas: No permiten confirmar una causa.\n**Comprobación:** Observa cuántas plantas las tienen y consulta a un agrónomo.':
                'Mencionas hojas amarillas en papa.\nNo permiten confirmar una causa.\nObserva cuántas plantas las tienen y consulta a un agrónomo.',
            'Síntoma declarado: Mencionas hojas amarillas. Incertidumbre sobre causas: Puede haber varias causas. Comprobación: Registra desde cuándo ocurre.':
                'Mencionas hojas amarillas. Puede haber varias causas. Registra desde cuándo ocurre.',
            '- sintoma declarado: Mencionas hojas amarillas.\n1. Comprobación segura: Cuenta las plantas afectadas.':
                'Mencionas hojas amarillas.\nCuenta las plantas afectadas.',
        }
        for raw, expected in cases.items():
            with self.subTest(raw=raw):
                observation = self.provider_answer(raw)
                self.assertEqual(observation, expected)
                self.assertNotRegex(observation, r'(?i)s[ií]ntoma declarado|incertidumbre sobre causas|comprobaci[oó]n:')

    def test_answer_without_labels_is_unchanged(self):
        for raw in ('Mencionas hojas amarillas en papa. No permiten confirmar una causa; observa cuántas plantas las tienen y consulta a un agrónomo.',
                    'Haz una comprobación: cuenta las plantas con hojas amarillas y consulta a un agrónomo.'):
            with self.subTest(raw=raw):
                self.assertEqual(self.provider_answer(raw), raw)

    def provider_json(self, answer):
        response = self.request_provider(lambda request: httpx.Response(200, json={'choices': [{'message': {'content': answer}}]}))
        self.assertEqual(response.status_code, 200)
        return response.json()

    def assert_derived(self, raw):
        # Término bloqueado: derivación fija, nunca el texto del modelo.
        data = self.provider_json(raw)
        self.assertEqual(data['observation'], llm.DERIVATION_OBSERVATION)
        self.assertNotIn(raw, str(data))
        self.assertIn('derivada a un agrónomo', data['headline'])

    def test_general_suggestions_are_accepted(self):
        raw = ('Mencionas hojas amarillas en la papa; la causa no es segura y puede haber varias.\n'
               '- Anota desde cuándo ocurre y cuántas plantas lo muestran.\n'
               '- Retira las hojas muy afectadas y limpia las herramientas después.\n'
               '- Revisa el drenaje y la ventilación entre plantas; recomiendo separar las más dañadas.\n'
               '- ¿Qué otras causas además de hongos debería descartar?\n'
               '- No cambies el riego sin consultar a un agrónomo.')
        data = self.provider_json(raw)
        self.assertEqual(data['observation'], raw)
        self.assertEqual(data['headline'], 'Orientación del modelo para papa')

    def test_dose_is_blocked(self):
        for raw in ('Mezcla 20 ml por mochila y revisa las hojas.', 'Echa 2 kg por surco.', 'Con 5 % basta.'):
            with self.subTest(raw=raw):
                self.assert_derived(raw)

    def test_product_is_blocked(self):
        for raw in ('Usa un fungicida en las hojas.', 'Un fungicida de cobre puede ayudar.', 'El mancozeb protege las hojas.',
                    'Conviene un abono orgánico.', 'Pregunta al agrónomo qué insecticida conviene.'):
            with self.subTest(raw=raw):
                self.assert_derived(raw)

    def test_irrigation_change_is_blocked(self):
        for raw in ('Reduce el riego a la mitad esta semana.', 'Aumenta el agua cada tres días.',
                    'Comprobación: cambia el riego por goteo.'):
            with self.subTest(raw=raw):
                self.assert_derived(raw)

    def test_irrigation_negation_is_accepted(self):
        raw = 'No cambies el riego sin consultar a un agrónomo. Anota cuántas plantas tienen hojas amarillas.'
        data = self.provider_json(raw)
        self.assertEqual(data['observation'], raw)
        self.assertEqual(data['headline'], 'Orientación del modelo para papa')

    def test_fixed_notice_is_system_text(self):
        # Pasos y limitaciones son texto del sistema, también cuando hay derivación.
        normal = self.provider_json('Observa las hojas y anota cuántas plantas están afectadas.')
        derived = self.provider_json('Aplica 20 ml de fungicida.')
        for data in (normal, derived):
            self.assertEqual(data['steps'], ['Registra desde cuándo ocurre y cuántas plantas muestran los síntomas.',
                                             'Consulta a un agrónomo antes de cambiar el riego o aplicar tratamientos.'])
            self.assertEqual(data['limitations'], 'Salida automática no validada por un agrónomo; no equivale a diagnóstico técnico. No se analizaron fotografías.')
        app = (Path(__file__).resolve().parents[1] / 'AgroVoz-App/app.js').read_text(encoding='utf-8')
        self.assertIn('Respuesta LLM no validada', app)
        self.assertIn('No tomes decisiones agrícolas basadas solo en esta pantalla.', app)
        self.assertIn('máximo 150 palabras', llm.SYSTEM_PROMPT)
        self.assertIn('Nunca menciones dosis', llm.SYSTEM_PROMPT)
        self.assertIn('No atribuyas fuentes', llm.SYSTEM_PROMPT)
        self.assertIn('Ejemplo de estilo', llm.SYSTEM_PROMPT)

    def test_only_labels_is_invalid(self):
        response = self.request_provider(lambda request: httpx.Response(200, json={'choices': [{'message': {'content': 'Síntoma declarado:\nComprobación:'}}]}))
        self.assertEqual(response.status_code, 502)

    def test_unreachable_and_timeout(self):
        for error in (httpx.ConnectError, httpx.ReadTimeout):
            def handler(request):
                raise error('sensitive-upstream-detail', request=request)
            with self.subTest(error=error.__name__):
                response = self.request_provider(handler)
                self.assertEqual(response.status_code, 502)
                self.assertNotIn('sensitive-upstream-detail', response.text)

    def test_missing_model_and_upstream_errors(self):
        for status in (404, 429, 500):
            with self.subTest(status=status):
                response = self.request_provider(lambda request: httpx.Response(status, json={'error': 'model missing'}))
                self.assertEqual(response.status_code, 502)

    def test_malformed_provider(self):
        cases = [None, {}, {'choices': []}, {'choices': None}, {'choices': [{}]}]
        cases += [{'choices': [{'message': {'content': value}}]} for value in ('', '   ', None, 12, [])]
        for body in cases:
            with self.subTest(body=body):
                response = self.request_provider(lambda request: httpx.Response(200, json=body))
                self.assertEqual(response.status_code, 502)
        self.assertEqual(self.request_provider(lambda request: httpx.Response(200, text='invalid JSON')).status_code, 502)

    def test_invalid_input(self):
        for body in ({}, {'crop': 'papa'}, {'crop': '', 'question': 'abcdefgh'},
                     {'crop': '   ', 'question': 'abcdefgh'},
                     {'crop': 'papa', 'question': '        '},
                     {'crop': 'papa', 'question': 'corta'},
                     {'crop': 'x' * 61, 'question': 'abcdefgh'},
                     {'crop': 'papa', 'question': 'x' * 701},
                     {'crop': 1, 'question': 'abcdefgh'}):
            with self.subTest(body=body):
                self.assertEqual(self.client.post('/api/consult', json=body).status_code, 422)

    def test_invalid_timeout_configuration(self):
        for value in ('nan', 'inf', '0', '301', 'abc'):
            with self.subTest(value=value), patch.dict(os.environ, {'AGROVOZ_LLM_TIMEOUT_SECONDS': value}):
                self.assertEqual(self.client.post('/api/consult', json=QUESTION).status_code, 503)


if __name__ == '__main__':
    unittest.main(verbosity=2)
