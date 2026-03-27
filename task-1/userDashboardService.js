angular.module('app')
  .constant('API_URL', 'https://api.example.com')

  .factory('UserDashboardService', function($http, API_URL) {
    var users = [];

    function loadUsers() {
      return $http.get(API_URL + '/users')
        .then(function(response) {
          users = response.data;
          return users;
        })
        .catch(function(error) {
          console.error('Failed to load users:', error);
          return [];
        });
    }

    return {
      loadUsers: loadUsers,

      getUsers: function() {
        return users;
      },

      getUser: function(id) {
        for (var i = 0; i < users.length; i++) {
          if (users[i].id === id) return users[i];
        }
        return null;
      },

      updateUser: function(id, changes) {
        return $http.put(API_URL + '/users/' + id, changes)
          .then(function() {
            return loadUsers();
          })
          .catch(function(error) {
            console.error('Failed to update user:', error);
            throw error;
          });
      },

      searchUsers: function(query) {
        var lowerQuery = (query || '').toLowerCase();
        var results = [];
        for (var i = 0; i < users.length; i++) {
          var name = (users[i].name || '').toLowerCase();
          var email = (users[i].email || '').toLowerCase();
          if (name.indexOf(lowerQuery) !== -1 ||
              email.indexOf(lowerQuery) !== -1) {
            results.push(users[i]);
          }
        }
        return results;
      }
    };
  });
