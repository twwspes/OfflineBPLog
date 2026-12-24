// MultipleChoiceRow.tsx

import React, { memo } from 'react';
import { StyleSheet, Dimensions } from 'react-native';
import { Text } from '@/components/UI/Text';
import { MainButtonClearImage } from '../UI/MainButtonClearImage';
import { FontSize } from '../../constants/FontSize';
import { Colors } from '../../constants/Colors';

const screenWidth = Math.round(Dimensions.get('window').width);

const styles = StyleSheet.create({
  subQuestionText: {
    fontSize: FontSize.bigTitle,
    paddingVertical: 5,
  },
  circleFocused: {
    width: screenWidth * 0.8,
    height: 80,
    backgroundColor: 'white',
    borderRadius: 0,
  },
  btnInnerPadding: {
    backgroundColor: 'white',
    height: 80,
    borderRadius: 0,
  },
  btnInnerPaddingSelected: {
    backgroundColor: Colors.blur,
    height: 80,
    borderRadius: 0,
  },
});

export interface MultipleChoiceRowProps {
  testID?: string;
  onPress: () => void;
  title: string;
  selected: boolean;
}

export const MultipleChoiceRow: React.FC<MultipleChoiceRowProps> = ({
  onPress,
  testID,
  title,
  selected,
}) => {
  return (
    <MainButtonClearImage
      testID={testID}
      style={styles.circleFocused}
      buttonStyle={
        selected ? styles.btnInnerPaddingSelected : styles.btnInnerPadding
      }
      onPress={onPress}
    >
      <Text style={styles.subQuestionText}>{title}</Text>
    </MainButtonClearImage>
  );
};

// Export memoized version
export const MemoizedMultipleChoiceRow = memo(
  MultipleChoiceRow,
  (prev, next) => {
    return prev.title === next.title && prev.testID === next.testID;
  },
);
