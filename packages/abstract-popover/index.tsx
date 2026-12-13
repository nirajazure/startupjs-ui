import { useState, useCallback, useEffect, useRef, useMemo, type ReactNode } from 'react'
import {
  Animated,
  Easing,
  Dimensions,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle
} from 'react-native'
import { pug, observer } from 'startupjs'
import { themed } from '@startupjs-ui/core'
import Portal from '@startupjs-ui/portal'
import getGeometry, { type PopoverGeometry } from './getGeometry'
import { createAnchorFollower, watchPresses, type FollowedAnchorMeasures } from './followAnchor'
import {
  PLACEMENTS_ORDER,
  type AbstractPopoverAttachment as Attachment,
  type AbstractPopoverPlacement as Placement,
  type AbstractPopoverPosition as Position
} from './constants'
import './index.cssx.styl'

export const _PropsJsonSchema = {/* AbstractPopoverProps */}

export interface AbstractPopoverProps {
  /** Additional cssx styleName(s) for the popover root */
  styleName?: any
  /** Custom styles for popover container */
  style?: StyleProp<ViewStyle>
  /** Ref to the anchor element (must support `measure`) */
  anchorRef: any
  /** Show/hide popover */
  visible?: boolean
  /** Primary position @default 'bottom' */
  position?: Position
  /** Attachment relative to anchor @default 'start' */
  attachment?: Attachment
  /** Ordered placements fallback list */
  placements?: readonly Placement[]
  /** Show arrow */
  arrow?: boolean
  /** Match popover width to anchor */
  matchAnchorWidth?: boolean
  /**
   * While open, measure the anchor every frame and move the popover when the
   * anchor moved (a bar that moves while a menu is open). A layout read per
   * frame while open: opt in only where the anchor moves.
   * @default false
   */
  followAnchor?: boolean
  /** Open animation duration (ms) @default 100 */
  durationOpen?: number
  /** Close animation duration (ms) @default 50 */
  durationClose?: number
  /** Wrap rendered popover node */
  renderWrapper?: (node: ReactNode) => ReactNode
  /** Called right before open animation starts */
  onRequestOpen?: () => void
  /** Called right before close animation starts */
  onRequestClose?: () => void
  /** Called after open animation ends */
  onOpenComplete?: (finished?: boolean) => void
  /** Called after close animation ends */
  onCloseComplete?: (finished?: boolean) => void
  /** Popover content */
  children?: ReactNode
  /** Stable test id for the popover surface (portal root) */
  testID?: string
}

function AbstractPopover ({
  visible: visibleProp,
  onCloseComplete,
  position = 'bottom',
  attachment = 'start',
  placements = PLACEMENTS_ORDER,
  arrow = false,
  matchAnchorWidth = false,
  durationOpen = 100,
  durationClose = 50,
  ...props
}: AbstractPopoverProps): ReactNode {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (visibleProp) setVisible(true)
  }, [visibleProp])

  const handleCloseComplete = useCallback((finished?: boolean) => {
    setVisible(false)
    onCloseComplete?.(finished)
  }, [onCloseComplete])

  if (!visible) return null

  return pug`
    Tether(
      ...props
      visible=visibleProp
      position=position
      attachment=attachment
      placements=placements
      arrow=arrow
      matchAnchorWidth=matchAnchorWidth
      durationOpen=durationOpen
      durationClose=durationClose
      onCloseComplete=handleCloseComplete
    )
  `
}

const Tether = observer(function TetherComponent ({
  styleName,
  style,
  anchorRef,
  visible,
  position = 'bottom',
  attachment = 'start',
  // IDEA: Is this property is redundant?
  // We can always find a better position if the specified position does not fit
  // Also we can use the same logic like in tether.io
  placements = PLACEMENTS_ORDER,
  arrow = false,
  matchAnchorWidth = false,
  followAnchor = false,
  durationOpen = 100,
  durationClose = 50,
  renderWrapper,
  onRequestOpen,
  onRequestClose,
  onOpenComplete,
  onCloseComplete,
  children,
  testID
}: AbstractPopoverProps): ReactNode {
  const flattenedStyle = StyleSheet.flatten(style) as ViewStyle | undefined
  if (!renderWrapper) renderWrapper = (node): ReactNode => node

  const [geometry, setGeometry] = useState<PopoverGeometry>()
  // followAnchor's place once the anchor moved while open. Its own state, so
  // following doesn't restart the open animation (the effect below runs it
  // again on every new `geometry`)
  const [followed, setFollowed] = useState<PopoverGeometry>()
  const tetherMeasuresRef = useRef<any>(null)
  const anchorMeasuresRef = useRef<FollowedAnchorMeasures | null>(null)
  // the popover's own node, for a press inside it (web)
  const rootRef = useRef<any>(null)
  const fadeAnim = useRef(new Animated.Value(0)).current
  const dimensions = useMemo(() => ({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height
  }), [])

  const animateIn = useCallback(() => {
    onRequestOpen?.()

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: durationOpen,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ]).start(({ finished }) => {
      onOpenComplete?.(finished)
    })
  }, [durationOpen, fadeAnim, onOpenComplete, onRequestOpen])

  const animateOut = useCallback(() => {
    onRequestClose?.()

    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: durationClose,
      easing: Easing.linear,
      useNativeDriver: true
    }).start(({ finished }) => {
      onCloseComplete?.(finished)
    })
  }, [durationClose, fadeAnim, onCloseComplete, onRequestClose])

  useEffect(() => {
    if (!geometry) return
    if (visible) animateIn()
    else animateOut()
  }, [animateIn, animateOut, geometry, visible])

  // IDEA: rewrite getGeometry in future
  // we can make geometry behaviout like in tether.js
  const place = useCallback((tetherMeasures: any, anchorMeasures: any) => getGeometry({
    placement: `${position}-${attachment}` as Placement,
    placements,
    arrow,
    matchAnchorWidth,
    dimensions,
    tetherMeasures,
    anchorMeasures
  }), [arrow, attachment, dimensions, matchAnchorWidth, placements, position])

  const calculateGeometry = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    // IDEA: we can pass measures to this component
    // instead of passing ref for the measurement
    // Also, add property that will manage where popover should appear
    // in portal or in at the place where component is called
    // maybe use PortalProvider to render it in the place where component is called
    anchorRef?.current?.measure?.((x: number, y: number, width: number, height: number, pageX: number, pageY: number) => {
      const anchorMeasures = { x, y, width, height, pageX, pageY }
      tetherMeasuresRef.current = nativeEvent.layout
      anchorMeasuresRef.current = anchorMeasures
      setGeometry(place(nativeEvent.layout, anchorMeasures))
      if (followAnchor) setFollowed(undefined)
    })
  }, [anchorRef, followAnchor, place])

  // followAnchor: while open, one measure of the anchor per frame; the
  // popover moves only when the anchor moved (more than half a pixel).
  // Stopped when it closes or unmounts. On web it stays put while a press
  // inside it is on, and follows once the press ends: a move between the
  // pointer's down and up would lose the press (React Native Web presses on
  // the click, which then goes to a common ancestor)
  const hasGeometry = !!geometry
  useEffect(() => {
    if (!followAnchor || !visible || !hasGeometry) return
    const follower = createAnchorFollower({
      measure: done => {
        const anchor = anchorRef?.current
        if (!anchor?.measure) return done(null)
        anchor.measure((x: number, y: number, width: number, height: number, pageX: number, pageY: number) => {
          done({ x, y, width, height, pageX, pageY })
        })
      },
      onMove: anchorMeasures => {
        anchorMeasuresRef.current = anchorMeasures
        setFollowed(place(tetherMeasuresRef.current, anchorMeasures))
      }
    })
    follower.start(anchorMeasuresRef.current)
    const stopWatching = Platform.OS === 'web' && typeof window !== 'undefined'
      ? watchPresses({
        target: window,
        isInside: (node: any) => !!node && !!rootRef.current?.contains?.(node),
        onPress: (pressing: boolean) => { follower.hold(pressing) }
      })
      : undefined
    return () => {
      stopWatching?.()
      follower.stop()
    }
  }, [anchorRef, followAnchor, hasGeometry, place, visible])
  const placed = followed ?? geometry

  // WORKAROUND
  // the minimum height fixes an issue where the 'onLayout' does not trigger
  // when children are undefined or have no size.
  const rootStyle: any = {
    top: placed ? placed.top : -99999,
    left: placed ? placed.left : -99999,
    opacity: fadeAnim,
    minHeight: 1
  }

  if (placed) {
    rootStyle.width = placed.width
  }

  const popover = pug`
    Animated.View.root(
      ref=rootRef
      style=[flattenedStyle, rootStyle]
      styleName=styleName
      onLayout=calculateGeometry
      testID=testID
    )
      if arrow && !!placed
        View.arrow(
          style={
            borderTopColor: flattenedStyle?.backgroundColor,
            left: placed.arrowLeft,
            top: placed.arrowTop
          }
          styleName=[placed.position]
        )
      = children
  `

  return pug`
    Portal
      = renderWrapper(popover)
  `
})

export default observer(themed('AbstractPopover', AbstractPopover))
