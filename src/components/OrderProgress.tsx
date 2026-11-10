import { StyleSheet, Text, View } from 'react-native'
import { ORDER_STAGES } from '../state/orders'
import { colors, fonts } from '../theme'

const STEP_HEIGHT = 88
const DOT_SIZE = 23

export default function OrderProgress({ stageIndex }: { stageIndex: number }) {
  return (
    <View style={styles.timeline}>
      <View style={styles.line} />
      {ORDER_STAGES.map((stage, i) => {
        const reached = i <= stageIndex
        return (
          <View key={stage.status} style={styles.step} accessible
            accessibilityLabel={`${stage.label}${reached ? ', done' : ', pending'}. ${stage.description}`}>
            <View style={[styles.dot, { backgroundColor: reached ? colors.brand : colors.brandSoft }]} />
            <Text style={[styles.label, { color: reached ? colors.brandDark : colors.muted }]}>{stage.label}</Text>
            <Text style={styles.description}>{stage.description}</Text>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  timeline: { marginTop: 27 },
  line: { position: 'absolute', left: 19, top: 2, width: 3,
    height: (ORDER_STAGES.length - 1) * STEP_HEIGHT + 7, borderRadius: 1, backgroundColor: colors.brandSoft },
  step: { height: STEP_HEIGHT, paddingLeft: 51 },
  dot: { position: 'absolute', left: 9, top: 0, width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  label: { marginTop: 1, fontFamily: fonts.bold, fontSize: 16 },
  description: { marginTop: 10, fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
})
