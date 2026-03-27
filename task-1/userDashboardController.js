angular.module('app')
  .controller('UserDashboardController', function($scope, UserDashboardService) {
    $scope.filteredUsers = [];
    $scope.isLoading = true;
    $scope.error = null;

    UserDashboardService.loadUsers()
      .then(function() {
        $scope.filteredUsers = UserDashboardService.searchUsers('');
      })
      .catch(function() {
        $scope.error = 'Failed to load users. Please try again.';
      })
      .finally(function() {
        $scope.isLoading = false;
      });

    $scope.onSearch = function() {
      var query = $scope.searchQuery || '';
      $scope.filteredUsers = UserDashboardService.searchUsers(query);
    };

    $scope.makeAdmin = function(user) {
      if (!confirm('Are you sure you want to make ' + user.name + ' an admin?')) {
        return;
      }

      UserDashboardService.updateUser(user.id, { role: 'admin' })
        .then(function() {
          $scope.filteredUsers = UserDashboardService.searchUsers($scope.searchQuery || '');
        })
        .catch(function() {
          $scope.error = 'Failed to update user. Please try again.';
        });
    };
  });
