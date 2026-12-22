import random
import time


def delay_print(text, delay=0.6):
    print(text)
    time.sleep(delay)


class AdvancedBaseball:
    def __init__(self):
        # 주자 상황: False면 주자 없음, True면 주자 있음
        self.runners = {1: False, 2: False, 3: False}
        self.score = 0
        self.outs = 0

    def show_field(self):
        """현재 루상의 주자 상황을 시각적으로 보여줍니다."""
        r1 = "◆" if self.runners[1] else "◇"
        r2 = "◆" if self.runners[2] else "◇"
        r3 = "◆" if self.runners[3] else "◇"
        print("\n" + "=" * 30)
        print(f"      [{r2}] 2루")
        print(f" [r3] 3루    [{r1}] 1루")
        print(f"현재 점수: {self.score} 점 | 아웃: {self.outs}")
        print("=" * 30)

    def batter_action(self):
        """타자가 타구 방향을 결정하는 함수"""
        print("\n[타석 입장] 어떤 타격을 하시겠습니까?")
        print("1) 당겨치기 (왼쪽 정면 돌파! 장타 확률 높음, 아웃 확률도 높음)")
        print("2) 밀어치기 (오른쪽으로 툭! 안타 확률 높음, 단타 위주)")

        while True:
            choice = input("선택 (1 또는 2): ")
            if choice in ['1', '2']:
                return int(choice)
            print("❌ 올바른 번호를 입력해주세요.")

    def run_decision(self, current_base):
        """안타가 났을 때 주자가 더 달릴지 말지 결정하는 함수"""
        print(f"🏃‍♂️ {current_base}루 주자 상황! 한 베이스 더 달리겠습니까?")
        print("1) 안전하게 멈춘다 (주루 멈춤)")
        print("2) 위험을 감수하고 더 달린다! (추가 진루 시도)")

        while True:
            choice = input("선택 (1 또는 2): ")
            if choice in ['1', '2']:
                return int(choice)
            print("❌ 올바른 번호를 입력해주세요.")

    def play_ball(self):
        delay_print("⚾ 9회말 역전 찬스 게임을 시작합니다! ⚾")

        # 처음 시작할 때 1, 2루에 주자를 채워둡니다 (세팅)
        self.runners[1] = True
        self.runners[2] = True

        while self.outs < 3:
            self.show_field()
            hit_direction = self.batter_action()

            # 투수의 투구와 타격 결과 계산
            pitch_type = random.randint(1, 2)  # 1: 직구, 2: 변화구

            print("\n투수가 공을 던졌습니다!")

            # 타구 방향 및 상성에 따른 결과
            if hit_direction == pitch_type:  # 타이밍이 맞음 -> 안타!
                if hit_direction == 1:
                    delay_print("💥 깡!! 왼쪽 측면을 강타하는 강한 대형 안타!!! (2루타 감)")
                    hit_type = 2
                else:
                    delay_print("✨ 툭! 오른쪽으로 부드럽게 밀어 친 안타! 코스가 좋습니다. (1루타 감)")
                    hit_type = 1

                # 주자 달리기 매커니즘 시작
                self.process_base_running(hit_type)

            else:  # 타이밍 안 맞음 -> 아웃
                delay_print("🔴 🛑 타이밍이 맞지 않아 내야 플라이 아웃됩니다!")
                self.outs += 1

            if self.score >= 2:  # 2점 내면 승리
                print("\n🎉 역전 성공!!! 경기를 승리로 장식합니다! 🎉")
                break

        if self.outs >= 3:
            print("\n❌ 쓰리아웃 패배... 경기가 종료되었습니다.")

    def process_base_running(self, hit_type):
        """안타 종류(1루타/2루타)에 따라 기존 주자들의 달리기(진루)를 제어합니다."""

        # 3루 주자 처리
        if self.runners[3]:
            delay_print("🏃‍♂️ 3루 주자는 여유롭게 홈인! 득점합니다.")
            self.score += 1
            self.runners[3] = False

        # 2루 주자 처리
        if self.runners[2]:
            print("\n[상황] 2루 주자가 3루를 돌았습니다!")
            decision = self.run_decision(2)
            if decision == 2:  # 더 달리기 선택
                if random.random() > 0.3:  # 70% 확률로 세이프
                    delay_print("🔥 슬라이딩!!! 세이프! 홈인 성공! 득점합니다.")
                    self.score += 1
                else:
                    delay_print("💀 아웃!!! 홈에서 포수 태그에 걸려 아웃당합니다!")
                    self.outs += 1
            else:
                delay_print("✋ 주자 멈춤! 안전하게 3루에 안착합니다.")
                self.runners[3] = True
            self.runners[2] = False

        # 1루 주자 처리
        if self.runners[1]:
            if hit_type == 2:  # 2루타일 때 1루 주자가 3루까지 갈지 선택
                print("\n[상황] 1루 주자가 2루를 지나 3루로 뜁니다!")
                decision = self.run_decision(1)
                if decision == 2:
                    if random.random() > 0.4:
                        delay_print("✨ 간발의 차이로 3루 세이프!")
                        self.runners[3] = True
                    else:
                        delay_print("💀 과욕이었습니다! 3루에서 횡사(아웃)합니다.")
                        self.outs += 1
                else:
                    delay_print("✋ 안전하게 2루에 멈춰 섭니다.")
                    self.runners[2] = True
            else:  # 1루타면 안전하게 2루로 이동
                self.runners[2] = True
            self.runners[1] = False

        # 타자 주자 배치
        if hit_type == 1:
            self.runners[1] = True
        elif hit_type == 2:
            self.runners[2] = True


if __name__ == "__main__":
    game = AdvancedBaseball()
    game.play_ball()