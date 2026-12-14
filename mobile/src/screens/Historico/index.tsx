import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { StatusPill } from '../../components/StatusPill';
import { useAuthContext } from '../../context/auth.context';
import { listarDiarios } from '../../services/diarios';
import { dataLegivel, statusVisivel, type Diario } from '../../shared/types';
import type { PrivateStackParamsList } from '../../routes';

type FiltroStatus = 'Todos' | 'Aguardando' | 'Autorizados' | 'Reprovados' | 'Automáticos';

const filtros: FiltroStatus[] = ['Todos', 'Aguardando', 'Autorizados', 'Reprovados', 'Automáticos'];

function correspondeAoFiltro(item: Diario, filtro: FiltroStatus): boolean {
  if (filtro === 'Todos') return true;
  const titulo = statusVisivel(item.status_auditoria).titulo;
  if (filtro === 'Aguardando') return titulo === 'Aguardando análise';
  if (filtro === 'Autorizados') return titulo === 'Autorizado';
  if (filtro === 'Reprovados') return titulo === 'Reprovado';
  return titulo === 'Classificação automática (revisar)';
}

export function HistoricoScreen({ navigation, route }: StackScreenProps<PrivateStackParamsList, 'Historico'>) {
  const { session } = useAuthContext();
  const [items, setItems] = useState<Diario[]>([]);
  const [filtro, setFiltro] = useState<FiltroStatus>('Todos');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const itemsFiltrados = useMemo(
    () => items.filter(item => correspondeAoFiltro(item, filtro)),
    [items, filtro],
  );

  const load = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    setError('');
    try {
      const result = await listarDiarios(session.token, route.params.obraId, 1);
      setItems(result.data.slice(0, 10));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar o histórico.');
    } finally {
      setBusy(false);
    }
  }, [session?.token, route.params.obraId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View className="flex-1 bg-fog">
      <FlatList
        data={itemsFiltrados}
        keyExtractor={item => String(item.id_diario)}
        contentContainerStyle={{ padding: 16, paddingBottom: 42, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={() => { void load(); }} />}
        ListHeaderComponent={
          <View className="mb-4">
            <Text className="text-xl font-bold text-navy">{route.params.obraNome}</Text>
            <Text className="text-muted mb-3">Filtre os 10 registros mais recentes por status.</Text>
            <View className="flex-row flex-wrap">
              {filtros.map(opcao => (
                <Pressable
                  key={opcao}
                  onPress={() => setFiltro(opcao)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filtro === opcao }}
                  className={`rounded-full px-3 py-2 mr-2 mb-2 border ${filtro === opcao ? 'bg-navy border-navy' : 'bg-white border-line'}`}
                >
                  <Text className={`font-bold text-xs ${filtro === opcao ? 'text-white' : 'text-navy'}`}>{opcao}</Text>
                </Pressable>
              ))}
            </View>
            {error ? <Text accessibilityRole="alert" className="text-red-700 mt-3">{error}</Text> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('Detalhe', {
              obraId: route.params.obraId,
              obraNome: route.params.obraNome,
              registro: item,
            })}
            accessibilityRole="button"
            className="bg-white border border-line rounded-2xl p-4 mb-3"
          >
            <Text className="font-bold text-navy">Diário #{item.id_diario}</Text>
            <Text className="text-muted my-1">{dataLegivel(item.data_registro)}</Text>
            <Text className="text-ink mb-3" numberOfLines={2}>{item.descricao}</Text>
            <StatusPill status={item.status_auditoria} />
            <Text className="text-orange font-bold mt-2">Ver detalhes</Text>
          </Pressable>
        )}
        ListEmptyComponent={!busy ? (
          <Text className="text-muted text-center py-10">
            {items.length === 0 ? 'Ainda não há registros nesta obra.' : 'Nenhum registro encontrado para este status.'}
          </Text>
        ) : undefined}
        ListFooterComponent={busy ? <ActivityIndicator color="#EB7437" className="my-4" /> : null}
      />
    </View>
  );
}
