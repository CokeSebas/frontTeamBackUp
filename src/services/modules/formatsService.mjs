export const createFormatsService = http => ({
  list: (config) => http.get('formats', config),
  subformats: async (config) => {
    const result = await http.get('subformats', config);
    if (!Array.isArray(result?.data)) return result;
    return {
      ...result,
      data: result.data.map(item => typeof item?.subFormatName === 'string' &&
        !String(item.abrevSubFormat ?? '').trim()
        ? { ...item, abrevSubFormat: item.subFormatName }
        : item),
    };
  },
  createSubformat: (payload) => http.post('subformats', payload),
});
